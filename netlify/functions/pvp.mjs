// /api/pvp/seek, /join, /tick, /cancel: live league battles (see server/pvp.mjs)
import { getStore } from '@netlify/blobs';
import * as webpush from 'web-push';
import { handlePvp } from '../../server/pvp.mjs';
export default async req => handlePvp(req, { store: getStore({ name: 'kiki-pvp', consistency: 'strong' }), subs: getStore({ name: 'kiki-push', consistency: 'strong' }), webpush, site: process.env.URL });
export const config = { path: '/api/pvp/*' };
