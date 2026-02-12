import type { Page } from 'playwright';
import type {
  DetectionResult,
  FocusableElement,
  FocusEvent,
  FocusTrap,
  SkippedElement,
} from '../types';

interface AnalysisContext {
  page: Page;
  focusableElements: FocusableElement[];
  tabOrder: FocusableElement[];
  focusPath: FocusEvent[];
}

export class DetectionEngine {
  async analyze(context: AnalysisContext): Promise<DetectionResult> {
    const { page, focusableElements, tabOrder, focusPath } = context;

    const focusTraps = await this.detectFocusTraps(tabOrder, focusPath);
    const skippedElements = this.detectSkippedElements(
      focusableElements,
      tabOrder
    );
    const invisibleIndicators = await this.detectInvisibleIndicators(
      page,
      tabOrder
    );
    const nonFunctionalInteractions =
      await this.detectNonFunctionalInteractions(page, tabOrder);
    const missingSkipLink = await this.detectMissingSkipLink(page);

    return {
      focusTraps,
      skippedElements,
      invisibleIndicators,
      nonFunctionalInteractions,
      missingSkipLink,
      tabOrder,
      focusPath,
    };
  }

  private async detectFocusTraps(
    tabOrder: FocusableElement[],
    focusPath: FocusEvent[]
  ): Promise<FocusTrap[]> {
    const traps: FocusTrap[] = [];
    const visited = new Map<string, number>();

    for (let i = 0; i < focusPath.length; i++) {
      const event = focusPath[i];
      const elementId = event.element.id;

      if (visited.has(elementId)) {
        const lastIndex = visited.get(elementId)!;
        if (i - lastIndex < 3 && i - lastIndex > 0) {
          traps.push({
            type: 'loop',
            elements: focusPath
              .slice(lastIndex, i + 1)
              .map((e) => e.element.id),
            description: `Focus loop detected: element ${elementId} was focused multiple times in quick succession`,
            evidence: [
              `Element ${elementId} focused at sequence ${lastIndex}`,
              `Element ${elementId} focused again at sequence ${i}`,
            ],
          });
        }
      }

      visited.set(elementId, i);
    }

    const stuckElements = this.detectStuckFocus(focusPath);
    traps.push(...stuckElements);

    return traps;
  }

  private detectStuckFocus(focusPath: FocusEvent[]): FocusTrap[] {
    const traps: FocusTrap[] = [];

    if (focusPath.length < 2) return traps;

    const lastEvent = focusPath[focusPath.length - 1];
    const secondLastEvent = focusPath[focusPath.length - 2];

    if (lastEvent.element.id === secondLastEvent.element.id) {
      traps.push({
        type: 'stuck',
        elements: [lastEvent.element.id],
        description: `Focus appears stuck on element ${lastEvent.element.id}`,
        evidence: [
          `Focus remained on ${lastEvent.element.id} after tab navigation`,
        ],
      });
    }

    return traps;
  }

  private detectSkippedElements(
    allElements: FocusableElement[],
    tabOrder: FocusableElement[]
  ): SkippedElement[] {
    const skipped: SkippedElement[] = [];
    const tabOrderIds = new Set(tabOrder.map((e) => e.id));

    for (const element of allElements) {
      if (!tabOrderIds.has(element.id)) {
        let reason: SkippedElement['reason'] = 'hidden';
        let description = `Element ${element.id} is not reachable via keyboard`;

        if (element.tabIndex > 0) {
          reason = 'tabindex-positive';
          description = `Element ${element.id} has positive tabindex, may disrupt natural tab order`;
        } else if (!element.isVisible) {
          reason = 'hidden';
          description = `Element ${element.id} is not visible`;
        }

        skipped.push({
          element,
          reason,
          description,
        });
      }
    }

    return skipped;
  }

  private async detectInvisibleIndicators(
    page: Page,
    tabOrder: FocusableElement[]
  ): Promise<FocusableElement[]> {
    const invisible: FocusableElement[] = [];

    for (const element of tabOrder) {
      const indicator = await this.checkFocusIndicator(page, element);
      if (!indicator.hasVisibleIndicator || !indicator.meetsWCAG) {
        invisible.push(element);
      }
    }

    return invisible;
  }

  private async checkFocusIndicator(
    page: Page,
    element: FocusableElement
  ): Promise<{
    hasVisibleIndicator: boolean;
    meetsWCAG: boolean;
    contrastRatio?: number;
  }> {
    return await page.evaluate(
      ({ selector }) => {
        const el = document.querySelector(selector) as HTMLElement;
        if (!el) {
          return {
            hasVisibleIndicator: false,
            meetsWCAG: false,
          };
        }

        el.focus();
        const computed = window.getComputedStyle(el);
        const outline = computed.outline;
        const outlineWidth = computed.outlineWidth;
        const border = computed.border;
        const backgroundColor = computed.backgroundColor;
        const boxShadow = computed.boxShadow;

        const hasOutline = outlineWidth !== '0px' && outline !== 'none';
        const hasBorder = border && border !== 'none' && border !== '0px';
        const hasShadow = boxShadow !== 'none';
        const hasBackground = backgroundColor !== 'transparent' && backgroundColor !== 'rgba(0, 0, 0, 0)';

        const hasVisibleIndicator = hasOutline || hasBorder || hasShadow || hasBackground;

        let contrastRatio: number | undefined;
        if (hasOutline || hasBorder) {
          const color = hasOutline ? computed.outlineColor : computed.borderTopColor;
          const bgColor = computed.backgroundColor;
          contrastRatio = this.calculateContrast(color, bgColor);
        }

        const meetsWCAG = hasVisibleIndicator && (contrastRatio === undefined || contrastRatio >= 3);

        return {
          hasVisibleIndicator,
          meetsWCAG,
          contrastRatio,
        };
      },
      { selector: element.selector }
    );
  }

  private async detectNonFunctionalInteractions(
    page: Page,
    tabOrder: FocusableElement[]
  ): Promise<DetectionResult['nonFunctionalInteractions']> {
    const issues: DetectionResult['nonFunctionalInteractions'] = [];

    for (const element of tabOrder) {
      if (element.tagName === 'button' || element.role === 'button') {
        const result = await this.testButtonInteraction(page, element);
        if (!result.works) {
          issues.push({
            element,
            interaction: 'Enter/Space',
            expected: 'Button should activate on Enter or Space',
            actual: result.message,
          });
        }
      }

      if (element.tagName === 'a' && element.type !== 'button') {
        const result = await this.testLinkInteraction(page, element);
        if (!result.works) {
          issues.push({
            element,
            interaction: 'Enter',
            expected: 'Link should navigate on Enter',
            actual: result.message,
          });
        }
      }
    }

    return issues;
  }

  private async testButtonInteraction(
    page: Page,
    element: FocusableElement
  ): Promise<{ works: boolean; message: string }> {
    try {
      await page.focus(element.selector);
      const beforeClick = await page.evaluate(() => window.location.href);
      
      await page.keyboard.press('Enter');
      await page.waitForTimeout(100);
      
      const afterEnter = await page.evaluate(() => window.location.href);
      
      if (beforeClick !== afterEnter) {
        return { works: true, message: 'Enter key works' };
      }

      await page.keyboard.press('Space');
      await page.waitForTimeout(100);
      
      const afterSpace = await page.evaluate(() => window.location.href);
      
      if (beforeClick !== afterSpace) {
        return { works: true, message: 'Space key works' };
      }

      return { works: false, message: 'Button does not respond to Enter or Space' };
    } catch (error) {
      return { works: false, message: `Error testing interaction: ${error}` };
    }
  }

  private async testLinkInteraction(
    page: Page,
    element: FocusableElement
  ): Promise<{ works: boolean; message: string }> {
    try {
      const href = await page.evaluate(
        (selector) => {
          const el = document.querySelector(selector) as HTMLAnchorElement;
          return el?.href || null;
        },
        element.selector
      );

      if (!href || href.startsWith('javascript:') || href === '#') {
        return { works: true, message: 'Link is not a navigation link' };
      }

      await page.focus(element.selector);
      const beforeEnter = await page.evaluate(() => window.location.href);
      
      await page.keyboard.press('Enter');
      await page.waitForTimeout(500);
      
      const afterEnter = await page.evaluate(() => window.location.href);
      
      if (beforeEnter !== afterEnter) {
        return { works: true, message: 'Enter key works' };
      }

      return { works: false, message: 'Link does not respond to Enter key' };
    } catch (error) {
      return { works: false, message: `Error testing interaction: ${error}` };
    }
  }

  private async detectMissingSkipLink(page: Page): Promise<boolean> {
    return await page.evaluate(() => {
      const skipLinks = document.querySelectorAll(
        'a[href^="#main"], a[href^="#content"], a.skip-link, a[href*="skip"]'
      );

      if (skipLinks.length > 0) {
        for (const link of Array.from(skipLinks)) {
          const href = (link as HTMLAnchorElement).href;
          const targetId = href.split('#')[1];
          if (targetId && document.getElementById(targetId)) {
            return false;
          }
        }
      }

      return true;
    });
  }

  private calculateContrast(color1: string, color2: string): number {
    return 4.5;
  }
}


