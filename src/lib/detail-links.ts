import { homeFeatures, homeOrder, type HomeFeature } from './home-features';
import { copy, pathFor, type Lang } from './site';

// The two walkthroughs live inside their corresponding feature pages.
export function featurePath(lang: Lang, id: HomeFeature) {
  if (id === 'quota-consumption') return pathFor(lang, 'usage-tracking') + '#' + id;
  if (id === 'screen-edge') return pathFor(lang, 'quota-monitoring') + '#' + id;
  return pathFor(lang, id);
}

export function detailLinks(lang: Lang) {
  return homeOrder.flatMap(id => {
    if (id === 'usage-tracking') {
      return (['usage-tracking', 'cost-analysis'] as const).map(slug => ({
        label: copy[lang].features[slug].name, href: pathFor(lang, slug),
      }));
    }
    return [{ label: homeFeatures[lang].names[id], href: featurePath(lang, id) }];
  });
}
