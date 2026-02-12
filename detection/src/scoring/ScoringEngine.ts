import type {
  DetectionResult,
  ScoringResult,
  CriteriaResult,
  SubsectionResult,
} from '../types';

export class ScoringEngine {
  evaluate(detection: DetectionResult): ScoringResult {
    const criteria: CriteriaResult[] = [
      this.evaluateFocusManagement(detection),
      this.evaluateReachability(detection),
      this.evaluateConsistency(detection),
      this.evaluateRecovery(detection),
      this.evaluateSkipLinks(detection),
    ];

    const passedCriteria = criteria.filter((c) => c.passed).length;
    const failedCriteria = criteria.filter((c) => !c.passed && !c.requiresManualCheck).length;
    const manualCheckRequired = criteria.filter((c) => c.requiresManualCheck).length;

    const overallPassed = failedCriteria === 0 && manualCheckRequired === 0;

    return {
      criteria,
      overallPassed,
      summary: {
        totalCriteria: criteria.length,
        passedCriteria,
        failedCriteria,
        manualCheckRequired,
      },
    };
  }

  private evaluateFocusManagement(detection: DetectionResult): CriteriaResult {
    const subsections: SubsectionResult[] = [];

    subsections.push({
      name: 'No Focus Traps',
      standard: 'WCAG 2.1.2 - No Keyboard Trap',
      passed: detection.focusTraps.length === 0,
      requiresManualCheck: false,
      evidence: detection.focusTraps.map((trap) => trap.description),
      description: 'All interactive elements can be navigated away from using only keyboard',
    });

    subsections.push({
      name: 'Visible Focus Indicators',
      standard: 'WCAG 2.4.7 - Focus Visible',
      passed: detection.invisibleIndicators.length === 0,
      requiresManualCheck: detection.invisibleIndicators.length > 0,
      evidence: detection.invisibleIndicators.map(
        (el) => `Element ${el.id} has invisible or unclear focus indicator`
      ),
      description: 'All focusable elements have visible focus indicators with sufficient contrast',
    });

    const allSubsectionsPassed = subsections.every((s) => s.passed);
    const hasManualChecks = subsections.some((s) => s.requiresManualCheck);

    return {
      name: 'Focus Management',
      passed: allSubsectionsPassed && !hasManualChecks,
      requiresManualCheck: hasManualChecks,
      subsections,
      feedback: this.generateFeedback(subsections, 'Focus Management'),
    };
  }

  private evaluateReachability(detection: DetectionResult): CriteriaResult {
    const subsections: SubsectionResult[] = [];

    subsections.push({
      name: 'All Elements Reachable',
      standard: 'WCAG 2.1.1 - Keyboard',
      passed: detection.skippedElements.length === 0,
      requiresManualCheck: false,
      evidence: detection.skippedElements.map((skip) => skip.description),
      description: 'All interactive elements are reachable via keyboard navigation',
    });

    subsections.push({
      name: 'Natural Tab Order',
      standard: 'WCAG 2.4.3 - Focus Order',
      passed: detection.skippedElements.filter((s) => s.reason === 'tabindex-positive').length === 0,
      requiresManualCheck: detection.skippedElements.some((s) => s.reason === 'tabindex-positive'),
      evidence: detection.skippedElements
        .filter((s) => s.reason === 'tabindex-positive')
        .map((s) => `Element ${s.element.id} has positive tabindex, disrupting natural order`),
      description: 'Tab order follows a logical sequence that preserves meaning',
    });

    const allSubsectionsPassed = subsections.every((s) => s.passed);
    const hasManualChecks = subsections.some((s) => s.requiresManualCheck);

    return {
      name: 'Reachability',
      passed: allSubsectionsPassed && !hasManualChecks,
      requiresManualCheck: hasManualChecks,
      subsections,
      feedback: this.generateFeedback(subsections, 'Reachability'),
    };
  }

  private evaluateConsistency(detection: DetectionResult): CriteriaResult {
    const subsections: SubsectionResult[] = [];

    subsections.push({
      name: 'Keyboard Interactions Work',
      standard: 'WCAG 2.1.1 - Keyboard',
      passed: detection.nonFunctionalInteractions.length === 0,
      requiresManualCheck: false,
      evidence: detection.nonFunctionalInteractions.map(
        (issue) => `${issue.element.id}: ${issue.actual}`
      ),
      description: 'All keyboard interactions (Enter, Space, Arrow keys) function as expected',
    });

    subsections.push({
      name: 'Consistent Focus Behavior',
      standard: 'WCAG 3.2.4 - Consistent Identification',
      passed: detection.focusTraps.filter((t) => t.type === 'loop').length === 0,
      requiresManualCheck: false,
      evidence: detection.focusTraps
        .filter((t) => t.type === 'loop')
        .map((t) => t.description),
      description: 'Focus behavior is consistent and predictable',
    });

    const allSubsectionsPassed = subsections.every((s) => s.passed);
    const hasManualChecks = subsections.some((s) => s.requiresManualCheck);

    return {
      name: 'Consistency',
      passed: allSubsectionsPassed && !hasManualChecks,
      requiresManualCheck: hasManualChecks,
      subsections,
      feedback: this.generateFeedback(subsections, 'Consistency'),
    };
  }

  private evaluateRecovery(detection: DetectionResult): CriteriaResult {
    const subsections: SubsectionResult[] = [];

    subsections.push({
      name: 'No Stuck Focus',
      standard: 'WCAG 2.1.2 - No Keyboard Trap',
      passed: detection.focusTraps.filter((t) => t.type === 'stuck').length === 0,
      requiresManualCheck: false,
      evidence: detection.focusTraps
        .filter((t) => t.type === 'stuck')
        .map((t) => t.description),
      description: 'Users can always recover from focus issues',
    });

    subsections.push({
      name: 'Escape Mechanisms',
      standard: 'WCAG 2.1.2 - No Keyboard Trap',
      passed: true,
      requiresManualCheck: true,
      evidence: [],
      description: 'Modal dialogs and overlays can be closed with Escape key (requires manual verification)',
    });

    const allSubsectionsPassed = subsections.every((s) => s.passed);
    const hasManualChecks = subsections.some((s) => s.requiresManualCheck);

    return {
      name: 'Recovery',
      passed: allSubsectionsPassed && !hasManualChecks,
      requiresManualCheck: hasManualChecks,
      subsections,
      feedback: this.generateFeedback(subsections, 'Recovery'),
    };
  }

  private evaluateSkipLinks(detection: DetectionResult): CriteriaResult {
    const subsections: SubsectionResult[] = [];

    subsections.push({
      name: 'Skip to Main Content',
      standard: 'WCAG 2.4.1 - Bypass Blocks',
      passed: !detection.missingSkipLink,
      requiresManualCheck: false,
      evidence: detection.missingSkipLink
        ? ['No skip to main content link found']
        : ['Skip to main content link present'],
      description: 'A mechanism exists to skip repetitive navigation links',
    });

    const allSubsectionsPassed = subsections.every((s) => s.passed);
    const hasManualChecks = subsections.some((s) => s.requiresManualCheck);

    return {
      name: 'Skip Links',
      passed: allSubsectionsPassed && !hasManualChecks,
      requiresManualCheck: hasManualChecks,
      subsections,
      feedback: this.generateFeedback(subsections, 'Skip Links'),
    };
  }

  private generateFeedback(subsections: SubsectionResult[], category: string): string[] {
    const feedback: string[] = [];

    const failed = subsections.filter((s) => !s.passed && !s.requiresManualCheck);
    const manual = subsections.filter((s) => s.requiresManualCheck);

    if (failed.length > 0) {
      feedback.push(`${category}: ${failed.length} issue(s) found that need to be fixed`);
      failed.forEach((sub) => {
        feedback.push(`  - ${sub.name}: ${sub.description}`);
        if (sub.evidence.length > 0) {
          feedback.push(`    Evidence: ${sub.evidence.slice(0, 2).join(', ')}`);
        }
      });
    }

    if (manual.length > 0) {
      feedback.push(`${category}: ${manual.length} item(s) require manual verification`);
      manual.forEach((sub) => {
        feedback.push(`  - ${sub.name}: ${sub.description}`);
      });
    }

    if (failed.length === 0 && manual.length === 0) {
      feedback.push(`${category}: All checks passed`);
    }

    return feedback;
  }
}


