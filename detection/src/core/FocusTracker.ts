import type { FocusableElement, FocusEvent } from '../types';

export class FocusTracker {
  private focusSequence: FocusEvent[] = [];
  private sequenceCounter = 0;
  private visitedElements = new Set<string>();

  recordFocus(
    element: FocusableElement,
    action: FocusEvent['action']
  ): FocusEvent {
    const event: FocusEvent = {
      timestamp: Date.now(),
      element,
      action,
      sequence: this.sequenceCounter++,
    };

    this.focusSequence.push(event);
    this.visitedElements.add(element.id);

    return event;
  }

  getFocusPath(): FocusEvent[] {
    return [...this.focusSequence];
  }

  getTabOrder(): FocusableElement[] {
    return this.focusSequence
      .map((event) => event.element)
      .filter(
        (element, index, self) =>
          index === self.findIndex((e) => e.id === element.id)
      );
  }

  hasVisited(elementId: string): boolean {
    return this.visitedElements.has(elementId);
  }

  reset(): void {
    this.focusSequence = [];
    this.sequenceCounter = 0;
    this.visitedElements.clear();
  }

  getSequenceLength(): number {
    return this.focusSequence.length;
  }
}


