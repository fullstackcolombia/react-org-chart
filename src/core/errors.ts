/** Problems found in the data. They are reported, never thrown while drawing. */

export type OrgChartErrorCode = 'DUPLICATE_ID' | 'MISSING_PARENT' | 'CYCLE' | 'EXPORT_FAILED';

/** Error with a stable `code` and, when it applies, the id of the offending node. */
export class OrgChartError extends Error {
  readonly code: OrgChartErrorCode;
  readonly nodeId: string | undefined;

  constructor(code: OrgChartErrorCode, message: string, nodeId?: string) {
    super(message);
    this.name = 'OrgChartError';
    this.code = code;
    this.nodeId = nodeId;
  }
}
