// Barrel Export Module: Chemical Reactions Engine, Guided 3D Protocols, Titration & Electrochemistry
// QazChem 3D Platform — Scientifically Verified Laboratory Engine

export { LAB_REAGENTS } from './lab/reagentsCatalog.js';
export {
  CHEMICAL_REACTIONS_DB,
  resolveReagentMixture,
} from './lab/reactionMixtureEngine.js';
export { GUIDED_EXPERIMENTS_3D } from './lab/guidedExperiments3D.js';
export {
  TITRATION_SYSTEMS,
  computeTitrationCurve,
  GALVANIC_CELLS_DB,
  computeNernstPotential,
} from './lab/titrationAndElectrochem.js';
