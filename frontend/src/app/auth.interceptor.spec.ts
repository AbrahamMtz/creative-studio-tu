/**
 * Copyright 2026 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import {TestBed} from '@angular/core/testing';
import {
  HTTP_INTERCEPTORS,
  HttpClient,
  provideHttpClient,
  withInterceptorsFromDi,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import {of} from 'rxjs';
import {AuthInterceptor} from './auth.interceptor';
import {AuthService} from './common/services/auth.service';
import {environment} from '../environments/environment';

describe('AuthInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authServiceSpy: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj('AuthService', [
      'getValidIdentityPlatformToken$',
      'logout',
    ]);
    authServiceSpy.getValidIdentityPlatformToken$.and.returnValue(
      of('test-token'),
    );

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        {provide: AuthService, useValue: authServiceSpy},
        {
          provide: HTTP_INTERCEPTORS,
          useClass: AuthInterceptor,
          multi: true,
        },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('skips Authorization header for static assets and SVGs', () => {
    http.get('assets/images/lighting-icon.svg').subscribe();

    const req = httpMock.expectOne('assets/images/lighting-icon.svg');
    expect(req.request.headers.has('Authorization')).toBeFalse();
    expect(
      authServiceSpy.getValidIdentityPlatformToken$,
    ).not.toHaveBeenCalled();
    req.flush('<svg></svg>');
  });

  it('attaches Authorization header for /source_assets/* API endpoints', () => {
    const url = `${environment.backendURL}/source_assets/search`;
    http.post(url, {}).subscribe();

    const req = httpMock.expectOne(url);
    expect(req.request.headers.get('Authorization')).toBe('Bearer test-token');
    expect(authServiceSpy.getValidIdentityPlatformToken$).toHaveBeenCalledTimes(
      1,
    );
    req.flush({});
  });
});
