# Bread & Butter

Bread & Butter is a GitHub-hosted React web app for short-term personal finance accountability. It helps users turn small behavior changes into visible progress through challenge creation, weekly money planning, and tracker popups that fill as aligned actions are logged.

## Features

- Bread & Butter branding with a polished finance-focused dashboard
- Light, dark, and sepia theme switching
- Weekly money tally with income, taxes, investing, budget, and real income
- Two adaptive challenge suggestions based on the user’s active challenge mix
- Challenge setup flow for habit, trend, and purchase-based goals
- Individual tracker popup with progress bar, check-ins, and savings destination
- Local persistence with `localStorage`
- GitHub Pages deployment workflow

## Local development

```bash
npm install
npm run dev
```

## Production checks

```bash
npm run build
npm run lint
```

## GitHub Pages deployment

This repo includes a GitHub Actions workflow at `.github/workflows/deploy.yml`.

To publish:

1. Push to the `main` branch.
2. In GitHub, open `Settings > Pages`.
3. Set the source to `GitHub Actions`.
4. The workflow will build the app and deploy the `dist` output automatically.
