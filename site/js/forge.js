/** Builds point clouds off the main thread. */
import { SHAPES } from './shapes.js';
onmessage = ({ data: { name, n } }) => { const d = SHAPES[name](n); postMessage({ name, d }, [d.buffer]); };
