import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, switchMap, timer } from 'rxjs';
import { NewsArticle, NewsService } from '../../core/news.service';

@Component({
  selector: 'app-digi-news-page',
  standalone: true,
  templateUrl: './digi-news-page.component.html',
  styleUrl: './digi-news-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DigiNewsPageComponent {
  private readonly newsService = inject(NewsService);
  private readonly destroyRef = inject(DestroyRef);

  readonly articles = signal<NewsArticle[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);

  constructor() {
    timer(0, 15 * 60_000)
      .pipe(
        switchMap(() =>
          this.newsService.getFrenchNews().pipe(
            catchError(() => {
              this.loading.set(false);
              this.error.set(true);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((articles) => {
        this.articles.set(articles);
        this.loading.set(false);
        this.error.set(false);
      });
  }
}
