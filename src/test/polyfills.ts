// jsdom has no TextEncoder/TextDecoder, and react-router needs them at import time.
import {TextDecoder, TextEncoder} from 'util';

Object.assign(globalThis, {TextDecoder, TextEncoder});
