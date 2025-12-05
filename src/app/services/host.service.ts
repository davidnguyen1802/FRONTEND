import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { HostStatisticsDTO, HostStatisticsParams, HostStatisticsResponse } from '../models/host-statistics.dto';
import { ApiResponse } from '../models/api-response';

@Injectable({
  providedIn: 'root'
})
export class HostService {
  private baseUrl = (environment.apiBaseUrl || 'http://localhost:8080').replace(/\/$/, '');
  private adminApiUrl = `${this.baseUrl}/admin/hosts`;

  constructor(private http: HttpClient) {}

  /**
   * Get hosts with statistics (Admin only)
   * GET /admin/hosts?page=0&size=20&sortBy=revenue&sortDir=desc
   * 
   * @param params - Query parameters for pagination, sorting, filtering
   * @returns Observable<ApiResponse<HostStatisticsResponse>>
   */
  getHostsWithStatistics(params: HostStatisticsParams): Observable<ApiResponse<HostStatisticsResponse>> {
    const url = `${this.adminApiUrl}`;
    
    let httpParams = new HttpParams();
    if (params.page !== undefined) httpParams = httpParams.set('page', params.page.toString());
    if (params.size !== undefined) httpParams = httpParams.set('size', params.size.toString());
    if (params.sortBy) httpParams = httpParams.set('sortBy', params.sortBy);
    if (params.sortDir) httpParams = httpParams.set('sortDir', params.sortDir);
    if (params.status) httpParams = httpParams.set('status', params.status);
    
    console.log('=======================================');
    console.log('🏠 HOST SERVICE - Getting hosts with statistics');
    console.log('   URL:', url);
    console.log('   Params:', params);
    console.log('   Timestamp:', new Date().toISOString());
    console.log('=======================================');
    
    return this.http.get<ApiResponse<HostStatisticsResponse>>(url, { params: httpParams }).pipe(
      tap(response => {
        console.log('✅ Hosts retrieved successfully:', response);
      }),
      catchError(error => {
        console.error('❌ Error getting hosts:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Suspend host account (Admin only)
   * PATCH /admin/hosts/{hostId}/suspend
   * - Set host account status to INACTIVE
   * - Host cannot login
   * - All properties automatically set to INACTIVE
   * - Properties hidden from all public APIs
   * 
   * @param hostId - The host ID to suspend
   * @returns Observable<ApiResponse<void>>
   */
  suspendHost(hostId: number): Observable<ApiResponse<void>> {
    const url = `${this.adminApiUrl}/${hostId}/suspend`;
    
    console.log('=======================================');
    console.log('🚫 HOST SERVICE - Suspending host');
    console.log('   URL:', url);
    console.log('   Host ID:', hostId);
    console.log('   Timestamp:', new Date().toISOString());
    console.log('=======================================');
    
    return this.http.patch<ApiResponse<void>>(url, {}).pipe(
      tap(response => {
        console.log('✅ Host suspended successfully:', response);
      }),
      catchError(error => {
        console.error('❌ Error suspending host:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Unsuspend host account (Admin only)
   * PATCH /admin/hosts/{hostId}/unsuspend
   * - Set host account status to ACTIVE
   * - Host can login again
   * - All properties automatically set to ACTIVE
   * - Properties visible on all public APIs
   * 
   * @param hostId - The host ID to unsuspend
   * @returns Observable<ApiResponse<void>>
   */
  unsuspendHost(hostId: number): Observable<ApiResponse<void>> {
    const url = `${this.adminApiUrl}/${hostId}/unsuspend`;
    
    console.log('=======================================');
    console.log('✅ HOST SERVICE - Unsuspending host');
    console.log('   URL:', url);
    console.log('   Host ID:', hostId);
    console.log('   Timestamp:', new Date().toISOString());
    console.log('=======================================');
    
    return this.http.patch<ApiResponse<void>>(url, {}).pipe(
      tap(response => {
        console.log('✅ Host unsuspended successfully:', response);
      }),
      catchError(error => {
        console.error('❌ Error unsuspending host:', error);
        return throwError(() => error);
      })
    );
  }
}
