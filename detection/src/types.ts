export interface FocusableElement {
  id: string;
  tagName: string;
  type?: string;
  role?: string;
  tabIndex: number;
  selector: string;
  textContent: string;
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  isVisible: boolean;
  isKeyboardAccessible: boolean;
  focusIndicator?: FocusIndicator;
}

export interface FocusIndicator {
  hasVisibleIndicator: boolean;
  contrastRatio?: number;
  meetsWCAG: boolean;
  indicatorType?: 'outline' | 'background' | 'border' | 'none';
}

export interface FocusEvent {
  timestamp: number;
  element: FocusableElement;
  action: 'tab' | 'shift-tab' | 'enter' | 'space' | 'arrow' | 'initial';
  sequence: number;
}

export interface FocusTrap {
  type: 'loop' | 'stuck' | 'container';
  elements: string[];
  description: string;
  evidence: string[];
}

export interface SkippedElement {
  element: FocusableElement;
  reason: 'tabindex-positive' | 'hidden' | 'aria-hidden' | 'display-none' | 'visibility-hidden';
  description: string;
}

export interface DetectionResult {
  focusTraps: FocusTrap[];
  skippedElements: SkippedElement[];
  invisibleIndicators: FocusableElement[];
  nonFunctionalInteractions: {
    element: FocusableElement;
    interaction: string;
    expected: string;
    actual: string;
  }[];
  missingSkipLink: boolean;
  tabOrder: FocusableElement[];
  focusPath: FocusEvent[];
}

export interface CriteriaResult {
  name: string;
  passed: boolean;
  requiresManualCheck: boolean;
  subsections: SubsectionResult[];
  feedback: string[];
}

export interface SubsectionResult {
  name: string;
  standard: string;
  passed: boolean;
  requiresManualCheck: boolean;
  evidence: string[];
  description: string;
}

export interface ScoringResult {
  criteria: CriteriaResult[];
  overallPassed: boolean;
  summary: {
    totalCriteria: number;
    passedCriteria: number;
    failedCriteria: number;
    manualCheckRequired: number;
  };
}

export interface NavigationResult {
  url: string;
  timestamp: number;
  detection: DetectionResult;
  scoring: ScoringResult;
  metadata: {
    pageTitle: string;
    totalElements: number;
    focusableElements: number;
    testDuration: number;
  };
  auditFailures?: Array<{
    element: FocusableElement;
    reason: string;
    tabIndex: number;
    textContent: string;
  }>;
  auditPassed?: boolean;
}


