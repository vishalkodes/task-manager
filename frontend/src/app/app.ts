import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Task, TaskService } from './task.service';

@Component({
  selector: 'app-root',
  imports: [FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private service = inject(TaskService);

  tasks = signal<Task[]>([]);
  error = signal('');
  title = '';
  description = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.service.getAll().subscribe({
      next: (t) => {
        this.tasks.set(t);
        this.error.set('');
      },
      error: () => this.error.set('Could not load tasks. Is the backend running?'),
    });
  }

  add(): void {
    const title = this.title.trim();
    if (!title) return;
    this.service
      .create({ title, description: this.description.trim(), completed: false })
      .subscribe({
        next: () => {
          this.title = '';
          this.description = '';
          this.load();
        },
        error: () => this.error.set('Could not add task.'),
      });
  }

  toggle(task: Task): void {
    this.service.update(task.id!, { ...task, completed: !task.completed }).subscribe({
      next: () => this.load(),
      error: () => this.error.set('Could not update task.'),
    });
  }

  remove(task: Task): void {
    this.service.delete(task.id!).subscribe({
      next: () => this.load(),
      error: () => this.error.set('Could not delete task.'),
    });
  }
}
