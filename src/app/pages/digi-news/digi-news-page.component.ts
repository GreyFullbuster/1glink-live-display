import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-digi-news-page',
  standalone: true,
  templateUrl: './digi-news-page.component.html',
  styleUrl: './digi-news-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DigiNewsPageComponent {
  readonly briefs = [
    { category: 'IA', title: 'Le flux de veille principal viendra alimenter cet emplacement.' },
    { category: 'Produit', title: 'Une seconde actualité courte, lisible en quelques secondes.' },
    { category: 'Tech', title: 'Le composant accepte facilement un flux RSS, CMS ou API.' },
  ];
}
