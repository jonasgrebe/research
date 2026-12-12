import type { Study } from "./journey";
import type { JourneyScene } from "./journey-types";
import type { Folio } from "./folio-plates";
import type { Story } from "./story-tools";

const stories: Record<Folio, () => Promise<Story>> = {
  defame: async () => (await import("../defame/defame-story")).defameStory,
  infact: async () => (await import("../infact/infact-story")).infactStory,
  eeb: async () => (await import("../erased-but-not-forgotten/eeb-story")).eebStory,
  plw: async () => (await import("../plw/plw-story")).plwStory,
  fire: async () => (await import("../fighting-fire-with-fire/fire-story")).fireStory,
  obliviate: async () => (await import("../obliviate/obliviate-story")).obliviateStory,
  tobac: async () => (await import("../token-by-token/tobac-story")).tobacStory,
};

type SceneFactory = (host: HTMLElement) => JourneyScene | Promise<JourneyScene>;

export async function loadScene(study: Study): Promise<SceneFactory> {
  if (study === "gem") return (await import("../gem/gem-scene")).createGemScene;
  if (study === "veto") return (await import("../veto/veto-scene")).createVetoScene;
  if (study === "iris") return (await import("../iris/iris-story")).createIrisScene;

  const [{ createFolioScene }, story] = await Promise.all([import("./folio-scene"), stories[study]()]);
  return (host) => createFolioScene(study, host, story);
}
