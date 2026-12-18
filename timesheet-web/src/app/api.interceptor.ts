import { HttpErrorResponse, HttpInterceptorFn } from "@angular/common/http";
import { environment } from "../environments/environment";
import { inject } from "@angular/core";
import { MatSnackBar } from "@angular/material/snack-bar";
import { catchError, throwError } from "rxjs";
import { errorMessage } from "./api.error";


export const apiInterceptor: HttpInterceptorFn = (req, next) => {

    const snackBar = inject(MatSnackBar);

    //whenever we make an api request the base url will be appened in front always
    const apiReq = req.clone({ url: environment.apiBaseUrl + req.url });
    
    return next(apiReq).pipe(
        catchError((err: HttpErrorResponse) => {
            if (err.status == 0 || err.status >= 500) {
                snackBar.open(errorMessage(err), 'Dismiss', { duration: 8000 });
            }
            return throwError(() => err);
        })
    )
};