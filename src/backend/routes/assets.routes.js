import { Router } from 'express';
import { toDetailDTO } from './presenters.js';

/*A launch's assets: by URL + metadata. Both routes return the full launch because adding or removing an asset canchange its available transitions: the `hasAtLeastOneAsset` guard depends
 on exactly this.
 */
export function createAssetsRouter({ launchService }) {
  const router = Router({ mergeParams: true });

  const requireEditable = (req, _res, next) => {
    try {
      launchService.assertEditable(req.params.id, req.actor);
      next();
    } catch (err) { next(err); }
  };

  router.post('/', requireEditable, (req, res, next) => {
    try {
      const launch = launchService.addAsset({ launchId: req.params.id, data: req.body, actor: req.actor });
      res.status(201).json(toDetailDTO(launch));
    } catch (err) { next(err); }
  });

  router.delete('/:assetId', (req, res, next) => {
    try {
      const launch = launchService.removeAsset({ launchId: req.params.id, assetId: req.params.assetId, actor: req.actor });
      res.json(toDetailDTO(launch));
    } catch (err) { next(err); }
  });

  return router;
}
