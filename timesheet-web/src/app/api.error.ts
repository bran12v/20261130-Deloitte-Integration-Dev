import { HttpErrorResponse } from "@angular/common/http";


// The JSON body that timesheet-service sends with every 4xx and 5xx response.
export interface ApiErrorBody {
    error: string;
    message: string;
    field?: string;
}

export function isApiErrorBody(value: unknown): value is ApiErrorBody {
    return (
        typeof value === 'object' &&
        value !== null &&
        'message' in value &&
        typeof value.message === 'string'
    )
}

// Turn any failure message into one sentence the user can read.
export function errorMessage(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
        // status 0 means no HTTP response AT ALL: the API is down, or CORS blocked it.
        if (err.status === 0) return 'The timesheet API could not be reached.'
        if (isApiErrorBody(err.error)) return err.error.message
        return err.message
    }
    return 'Something went wrong.' // not an error we were expecting.
}