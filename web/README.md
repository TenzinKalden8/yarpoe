# Yarpoe website

The website runs independently of Android. The home page uses four fictional listings. Local setup requires Node.js 22.17.1 or a later Node 22 patch and npm. The app builds from local fixture data without Firebase configuration.

From the repository root:

```sh
cd web
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). To run the same checks as website CI:

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

Run `npm start` after building to preview the production output. The listing model and publication policy are described in the [web data contract](../docs/web-data-contract.md).
