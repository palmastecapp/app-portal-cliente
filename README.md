# 📱 Portal do Cliente PalmasTec (`app-portal-cliente`)

Aplicativo móvel oficial **iOS e Android** do Portal do Cliente PalmasTec em **React Native + Expo (SDK 58) + Expo Router + NativeWind + TypeScript**, integrado ao ERP Web HSoft via `portal-bff`.

---

## 🛠️ Stack Principal

- **Framework:** React Native `0.88` + Expo SDK `58` + Expo Router (`src/app/`)
- **UI & Estilo:** NativeWind v4 (`tailwind.config.js`), Lucide Icons (`lucide-react-native`), fontes Google (`Plus Jakarta Sans`, `Inter`, `JetBrains Mono`)
- **Estado & Dados:** TanStack Query v5 (`src/hooks/`), Zustand v5 (`src/store/`), Axios (`1.8`) com refresh queue JWT
- **Segurança & Nativo:** `expo-secure-store`, `expo-local-authentication` (Face ID / Touch ID / Digital), `expo-file-system`, `expo-sharing`, `expo-intent-launcher`, `@shopify/flash-list`

---

## 🚀 Como Executar

```bash
cp .env.example .env
npm install
npx expo start
```

### Validações Locais
```bash
npm run typecheck   # tsc --noEmit
npm test            # Jest (unitários + stores + mappers)
```

### Builds Nativos Locais e Releases (`major.minor.fix`)
```bash
npx expo prebuild
npx expo run:ios       # Simulador / dispositivo iOS
npx expo run:android   # Emulador / dispositivo Android

# Compilar APK arm64 mantendo as 2 últimas versões em ./releases/ e copiando para /Volumes/Dev/APP PORTAL
npm run build:apk

# Incrementar versão (major.minor.fix + versionCode) e gerar APK automaticamente
npm run release:patch  # 0.1.0 -> 0.1.1
npm run release:minor  # 0.1.0 -> 0.2.0
npm run release:major  # 0.1.0 -> 1.0.0
```
