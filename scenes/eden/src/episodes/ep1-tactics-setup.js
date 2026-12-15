import { tacticsLook } from '../play/tactics.js';
import map from '../../assets/maps/ep1-map-tactics.png';
import eve from '../../assets/sprites/eve-5walk-outline.png';
import adam from '../../assets/sprites/adam-5walk-outline.png';
import serpent from '../../assets/sprites/serpent-2-outline.png';
import adamFace from '../../assets/portraits/adam-px.png';
import eveFace from '../../assets/portraits/eve-px.png';
import serpentFace from '../../assets/portraits/serpent-px.png';

globalThis.__episodeOverride = tacticsLook({
  map,
  sheets: { player: eve, adam, serpent },
  faces: { player: eveFace, adam: adamFace, serpent: serpentFace },
  zoom: 1.4,
});
