import { chromium, Browser, Page } from 'playwright';
import { FocusTracker } from './FocusTracker';
import { DetectionEngine } from '../engine/DetectionEngine';
import { ScoringEngine } from '../scoring/ScoringEngine';
import type {
  NavigationResult,
  FocusableElement,
  DetectionResult,
  ScoringResult,
} from '../types';

export class NavigationTester {
  private browser: Browser | null = null;
  private page: Page | null = null;
  private focusTracker: FocusTracker;
  private detectionEngine: DetectionEngine;
  private scoringEngine: ScoringEngine;
  private auditFailures: Array<{ 
    element: FocusableElement; 
    reason: string;
    tabIndex: number;
    textContent: string;
  }> = [];
  private auditPassed: boolean = true;

  constructor() {
    this.focusTracker = new FocusTracker();
    this.detectionEngine = new DetectionEngine();
    this.scoringEngine = new ScoringEngine();
  }

  async initialize(): Promise<void> {
    this.browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
  }

  async testNavigation(
    url: string,
    validationFn?: (element: FocusableElement) => boolean | Promise<boolean>
  ): Promise<NavigationResult> {
    if (!this.browser) {
      await this.initialize();
    }

    const startTime = Date.now();
    this.page = await this.browser!.newPage();

    try {
      await this.page.goto(url, { waitUntil: 'networkidle' });
      const pageTitle = await this.page.title();

      const focusableElements = await this.discoverFocusableElements();
      const tabOrder = await this.simulateKeyboardNavigation(focusableElements, validationFn);
      const focusPath = this.focusTracker.getFocusPath();

      const detection: DetectionResult = await this.detectionEngine.analyze({
        page: this.page,
        focusableElements,
        tabOrder,
        focusPath,
      });

      const scoring: ScoringResult = this.scoringEngine.evaluate(detection);

      const metadata = {
        pageTitle,
        totalElements: focusableElements.length,
        focusableElements: focusableElements.length,
        testDuration: Date.now() - startTime,
      };

      return {
        url,
        timestamp: Date.now(),
        detection,
        scoring,
        metadata,
        auditFailures: this.auditFailures.length > 0 ? this.auditFailures : undefined,
        auditPassed: this.auditPassed,
      };
    } finally {
      await this.page.close();
      this.focusTracker.reset();
    }
  }

  private async discoverFocusableElements(): Promise<FocusableElement[]> {
    if (!this.page) throw new Error('Page not initialized');

    return await this.page.evaluate(() => {
      const focusableSelectors = [
        'a[href]',
        'button:not([disabled])',
        'input:not([disabled])',
        'select:not([disabled])',
        'textarea:not([disabled])',
        '[tabindex]:not([tabindex="-1"])',
        '[contenteditable="true"]',
        'details summary',
        'audio[controls]',
        'video[controls]',
      ];

      function generateSelector(element: HTMLElement): string {
        if (element.id) return `#${element.id}`;

        if (element.className) {
          const classes = element.className
            .split(' ')
            .filter((c) => c)
            .join('.');
          if (classes) return `${element.tagName.toLowerCase()}.${classes}`;
        }

        let selector = element.tagName.toLowerCase();
        let parent = element.parentElement;
        let depth = 0;

        while (parent && depth < 3) {
          const siblings = Array.from(parent.children).filter(
            (c) => c.tagName === element.tagName
          );

          if (siblings.length > 1) {
            const idx = siblings.indexOf(element);
            selector = `${parent.tagName.toLowerCase()} > ${element.tagName.toLowerCase()}:nth-of-type(${idx + 1})`;
            break;
          }

          parent = parent.parentElement;
          depth++;
        }

        return selector;
      }

      const elements: FocusableElement[] = [];
      const seen = new Set<HTMLElement>();

      focusableSelectors.forEach((selector) => {
        document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
          if (seen.has(el)) return;
          seen.add(el);

          const rect = el.getBoundingClientRect();
          const computed = window.getComputedStyle(el);

          const isVisible =
            computed.display !== 'none' &&
            computed.visibility !== 'hidden' &&
            computed.opacity !== '0' &&
            rect.width > 0 &&
            rect.height > 0;

          if (!isVisible) return;

          const tabIndex = el.tabIndex >= 0 ? el.tabIndex : 0;
          const id = el.id || `element-${elements.length}`;

          elements.push({
            id,
            tagName: el.tagName.toLowerCase(),
            type: (el as HTMLInputElement).type,
            role: el.getAttribute('role') || undefined,
            tabIndex,
            selector: generateSelector(el), // ✅ FIXED HERE
            textContent: el.textContent?.trim().substring(0, 100) || '',
            boundingBox: {
              x: rect.x + window.scrollX,
              y: rect.y + window.scrollY,
              width: rect.width,
              height: rect.height,
            },
            isVisible,
            isKeyboardAccessible: true,
          });
        });
      });

      return elements;
    });
  }

  private async simulateKeyboardNavigation(
    elements: FocusableElement[],
    validationFn?: (element: FocusableElement) => boolean | Promise<boolean>
  ): Promise<FocusableElement[]> {
    if (!this.page) throw new Error('Page not initialized');

    const tabOrder: FocusableElement[] = [];
    this.focusTracker.reset();
    this.auditFailures = [];
    this.auditPassed = true;

    for (const element of elements) {
      try {
        if (validationFn) {
          const isValid = await validationFn(element);

          if (!isValid) {
            this.auditPassed = false;
            this.updateAudit(
              element,
              'Validation function returned false',
              element.tabIndex,
              element.textContent || 'No text content'
            );
          }
        }

        await this.page.focus(element.selector);
        await this.page.waitForTimeout(50);

        const focusedElement = await this.page.evaluate((selector) => {
          const el = document.querySelector(selector) as HTMLElement;
          if (!el) return null;

          const rect = el.getBoundingClientRect();
          return {
            id: el.id || selector,
            selector,
            boundingBox: {
              x: rect.x + window.scrollX,
              y: rect.y + window.scrollY,
              width: rect.width,
              height: rect.height,
            },
          };
        }, element.selector);

        if (focusedElement) {
          this.focusTracker.recordFocus(element, 'tab');
          tabOrder.push(element);
        }
      } catch (error) {
        console.warn(`Failed to focus element ${element.selector}:`, error);
      }
    }

    return tabOrder;
  }

  private updateAudit(
    element: FocusableElement,
    reason: string,
    tabIndex: number,
    textContent: string
  ): void {
    this.auditFailures.push({
      element,
      reason,
      tabIndex,
      textContent,
    });
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}
