import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Task {
  id?: number;
  title: string;
  description?: string;
  completed: boolean;
}

// Relative URL: in Docker, Nginx proxies /api to the Spring Boot backend.
// In local dev, proxy.conf.json does the same (see "npm start").
@Injectable({ providedIn: 'root' })
export class TaskService {
  private http = inject(HttpClient);
  private base = '/api/tasks';

  getAll(): Observable<Task[]> {
    return this.http.get<Task[]>(this.base);
  }
  create(task: Task): Observable<Task> {
    return this.http.post<Task>(this.base, task);
  }
  update(id: number, task: Task): Observable<Task> {
    return this.http.put<Task>(`${this.base}/${id}`, task);
  }
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
