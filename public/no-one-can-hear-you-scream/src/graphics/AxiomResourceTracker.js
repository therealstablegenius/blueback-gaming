import {ResourceScope} from './ResourceScope.js';
/** Root ownership registry shared by AxiomHyperEngine and the standalone game renderer. */
export class AxiomResourceTracker extends ResourceScope {
  constructor(){super('axiom-engine');}
}
export default AxiomResourceTracker;
