import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const context = host.switchToHttp();
    const request = context.getRequest<Request>();
    const response = context.getResponse<Response>();
    const databaseCode = (exception as { code?: string })?.code;
    const databaseErrors: Record<string, { status: number; message: string }> = {
      '23505': { status: HttpStatus.CONFLICT, message: 'Dữ liệu đã tồn tại.' },
      '23503': { status: HttpStatus.BAD_REQUEST, message: 'Dữ liệu tham chiếu không hợp lệ.' },
      '23514': { status: HttpStatus.BAD_REQUEST, message: 'Dữ liệu không thỏa điều kiện.' },
      '23502': { status: HttpStatus.BAD_REQUEST, message: 'Thiếu trường dữ liệu bắt buộc.' },
      '22P02': { status: HttpStatus.BAD_REQUEST, message: 'Định dạng dữ liệu không hợp lệ.' },
    };

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Đã xảy ra lỗi máy chủ.';
    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse();
      message = typeof body === 'string' ? body : (body as { message?: string | string[] }).message?.toString() || exception.message;
    } else if (databaseCode && databaseErrors[databaseCode]) {
      statusCode = databaseErrors[databaseCode].status;
      message = databaseErrors[databaseCode].message;
    } else {
      this.logger.error(`${request.method} ${request.url}`, exception instanceof Error ? exception.stack : String(exception));
    }

    response.status(statusCode).json({ statusCode, message, path: request.url, timestamp: new Date().toISOString() });
  }
}
