import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-social-page',
  standalone: true,
  templateUrl: './social-page.component.html',
  styleUrl: './social-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SocialPageComponent {
  readonly posts = [
    {
      tag: '1G-Life',
      title: 'La vie chez 1G-Link',
      excerpt: 'Cette carte pourra afficher automatiquement la dernière publication LinkedIn ou une sélection éditoriale.',
      meta: 'Flux social à connecter',
    },
    {
      tag: 'Expertise',
      title: 'Projets, équipes et expertises',
      excerpt: 'Le gabarit est prêt pour accueillir image, texte court, auteur et date de publication.',
      meta: 'Format TV',
    },
    {
      tag: 'Inside',
      title: 'Un mur social lisible de loin',
      excerpt: 'Typographie large, peu de texte, contraste fort et hiérarchie pensée pour un écran mural.',
      meta: 'Design system 1G-Link',
    },
  ];
}
