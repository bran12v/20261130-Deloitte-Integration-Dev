import { catchError, map, Observable, of } from "rxjs";
import { errorMessage } from "./api.error";


// What a page shows while the data loads, then either the data or the error
export interface LoadState<T> {
    loading: boolean;
    error: string | null;
    data: T | null
}

export function toLoadState<T>(source: Observable<T>): Observable<LoadState<T>> {
    // pipe is a function usable on observables, returns a new observable.
    return source.pipe(
        // the data finishes well =>
        map((data) => ({ loading: false, error: null, data })),
        // the data errors =>
        catchError((err: unknown) => of({ loading: false, error: errorMessage(err), data: null }))
    );
}