
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  get<T>(endpoint: string) {
    const url = /^https?:\/\//i.test(endpoint)
      ? endpoint
      : `${this.baseUrl}/${endpoint.replace(/^\/+/, '')}`;

    return this.http.get<T>(url);
  }

  post<T>(endpoint: string, body: unknown) {
    return this.http.post<T>(
      `${this.baseUrl}/${endpoint.replace(/^\/+/, '')}`,
      body
    );
  }

  put<T>(endpoint: string, body: unknown) {
    return this.http.put<T>(
      `${this.baseUrl}/${endpoint.replace(/^\/+/, '')}`,
      body
    );
  }

  patch<T>(endpoint: string, body: unknown) {
    return this.http.patch<T>(
      `${this.baseUrl}/${endpoint.replace(/^\/+/, '')}`,
      body
    );
  }

  delete<T>(endpoint: string) {
    return this.http.delete<T>(
      `${this.baseUrl}/${endpoint.replace(/^\/+/, '')}`
    );
  }
}
