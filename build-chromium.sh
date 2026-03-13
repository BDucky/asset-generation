DIRFRONTEND="../corjl-webapp"
DIRASSETGENERATION="../asset-generation"

cd $DIRFRONTEND
pnpm cli build chromium
cd $DIRASSETGENERATION
cp $DIRFRONTEND/chromium/dist/index.html lambdas/output/src/frontend/index.html
# cp $DIRFRONTEND/dist-chromium/index.html lambdas/image-generation-server/src/frontend/index.html
# cp $DIRFRONTEND/dist-chromium/index.html lambdas/image-generation-server/build/frontend/index.html
