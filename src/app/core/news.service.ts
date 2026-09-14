import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

interface RssToJsonResponse {
  status: string;
  items: RssToJsonItem[];
}

interface RssToJsonItem {
  title: string;
  pubDate: string;
  link: string;
  description: string;
}

export interface NewsArticle {
  id: string;
  category: string;
  title: string;
  summary: string;
  url: string;
  publishedAt: Date;
}

@Injectable({ providedIn: 'root' })
export class NewsService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = 'https://api.rss2json.com/v1/api.json';
  private readonly feedUrl =
    'https://www.service-public.gouv.fr/abonnements/rss/actu-actualites-particuliers.rss';

  getFrenchNews(): Observable<NewsArticle[]> {
    const params = new HttpParams().set('rss_url', this.feedUrl);

    return this.http.get<RssToJsonResponse>(this.endpoint, { params }).pipe(
      map((response) => {
        if (response.status !== 'ok') {
          throw new Error('Le flux d’actualités a retourné une erreur.');
        }

        return response.items.slice(0, 10).map((item, index) => ({
          id: item.link || `${item.pubDate}-${index}`,
          category: this.getCategory(item.title, item.link),
          title: item.title,
          summary: this.stripHtml(item.description),
          url: item.link,
          publishedAt: this.parseFeedDate(item.pubDate),
        }));
      }),
    );
  }

  private stripHtml(value: string): string {
    const document = new DOMParser().parseFromString(value, 'text/html');
    return (document.body.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  private parseFeedDate(value: string): Date {
    const normalized = value.includes('T') ? value : `${value.replace(' ', 'T')}Z`;
    return new Date(normalized);
  }

  private getCategory(title: string, url: string): string {
    const normalizedTitle = title.toLocaleLowerCase('fr');

    if (url.includes('entreprendre.')) return 'Entreprises';
    if (/emploi|salaire|alternant|travail/.test(normalizedTitle)) return 'Travail';
    if (/logement|apl|loyer/.test(normalizedTitle)) return 'Logement';
    if (/santé|vitale|handicap/.test(normalizedTitle)) return 'Santé';
    if (/prix|impôt|gaz|carburant|aide/.test(normalizedTitle)) return 'Pouvoir d’achat';
    return 'Vie pratique';
  }
}
