import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { Task, TaskService } from './task.service';

type Filter = 'all' | 'active' | 'done';

@Component({
  selector: 'app-root',
  imports: [FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private service = inject(TaskService);

  tasks = signal<Task[]>([]);
  filter = signal<Filter>('all');
  loading = signal(true);
  error = signal('');
  editingId = signal<number | null>(null);

  title = '';
  description = '';
  editTitle = '';

  visible = computed(() => {
    const all = this.tasks();
    switch (this.filter()) {
      case 'active':
        return all.filter((t) => !t.completed);
      case 'done':
        return all.filter((t) => t.completed);
      default:
        return all;
    }
  });
  remaining = computed(() => this.tasks().filter((t) => !t.completed).length);
  doneCount = computed(() => this.tasks().filter((t) => t.completed).length);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.service.getAll().subscribe({
      next: (t) => {
        this.tasks.set(t);
        this.error.set('');
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load tasks. Is the backend running?');
        this.loading.set(false);
      },
    });
  }

  setFilter(f: Filter): void {
    this.filter.set(f);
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

  startEdit(task: Task): void {
    this.editingId.set(task.id!);
    this.editTitle = task.title;
  }

  cancelEdit(): void {
    this.editingId.set(null);
  }

  saveEdit(task: Task): void {
    const title = this.editTitle.trim();
    if (!title) return;
    this.service.update(task.id!, { ...task, title }).subscribe({
      next: () => {
        this.editingId.set(null);
        this.load();
      },
      error: () => this.error.set('Could not save the change.'),
    });
  }

  remove(task: Task): void {
    if (!confirm(`Delete "${task.title}"?`)) return;
    this.service.delete(task.id!).subscribe({
      next: () => this.load(),
      error: () => this.error.set('Could not delete task.'),
    });
  }

  clearCompleted(): void {
    const done = this.tasks().filter((t) => t.completed);
    if (done.length === 0) return;
    forkJoin(done.map((t) => this.service.delete(t.id!))).subscribe({
      next: () => this.load(),
      error: () => this.error.set('Could not clear completed tasks.'),
    });
  }
}
