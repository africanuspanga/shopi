import { createRouter as createTanStackRouter } from '@tanstack/react-router'
import { NotFound } from '#/components/not-found'
import { shopRewrite } from '#/lib/host'
import { pageChange, photoArrives, photosTravel } from '#/lib/photo-travel'
import { routeTree } from './routeTree.gen'

export function getRouter() {
  const router = createTanStackRouter({
    routeTree,
    scrollRestoration: true,
    // At once, never gliding there (the page scrolls smoothly for its own links): Back lands where the buyer was.
    scrollRestorationBehavior: 'instant',
    // A product's photo goes with the buyer from card to page and back; every other page changes plainly.
    defaultViewTransition: photosTravel() && { types: pageChange },
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
    // A shop on its own domain drops its /<shop> prefix there (src/lib/host.ts); on shopi.tz this does nothing.
    rewrite: shopRewrite,
    defaultNotFoundComponent: () => <NotFound title="This page is not here" body="Check the link for a typo, or start again from the Shopi home page." />,
  })

  if (photosTravel()) router.subscribe('onRendered', photoArrives)
  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
