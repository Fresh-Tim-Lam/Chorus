/**
 * 文档编译错误契约：失败必须显式抛出，不把空/损坏输入伪装成成功文档。
 */
export type DocumentErrorCode = 'INVALID_INPUT' | 'UNSUPPORTED_FORMAT' | 'TOO_LARGE';

export class DocumentCompileError extends Error {
  readonly code: DocumentErrorCode;

  constructor(code: DocumentErrorCode, message: string) {
    super(message);
    this.name = 'DocumentCompileError';
    this.code = code;
  }
}
