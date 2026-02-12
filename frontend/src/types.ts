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
}

export interface FocusEvent {
  timestamp: number;
  element: FocusableElement;
  action: 'tab' | 'shift-tab' | 'enter' | 'space' | 'arrow' | 'initial';
  sequence: number;
}

export interface DetectionResult {
  focusTraps: any[];
  skippedElements: any[];
  invisibleIndicators: FocusableElement[];
  nonFunctionalInteractions: any[];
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
}


