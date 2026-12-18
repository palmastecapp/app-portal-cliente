# 🤖 AGENTS.md — Mobile (`app-portal-cliente`)

> Diretrizes técnicas e invariantes do aplicativo **Portal do Cliente PalmasTec** (iOS e Android) em React Native / Expo.

## Validação Obrigatória

Antes de concluir qualquer alteração em `app-portal-cliente/`:
```bash
npm run typecheck && npm test
```

## Invariantes Técnicos

1. **Provedor Exclusivo ERP Web HSoft (`portal-bff`):**
   - Toda comunicação REST passa pelas fachadas `authService`, `financeService`, `purchasesService`, `adminService` e `scopeService` em `src/services/`. Nunca importe `erpWebClient` ou `erpWebService` diretamente nas telas/componentes.
   - Não reintroduza código legado do ERP Arpa.
2. **Isolamento de Ambientes (Produção ↔ Homologação):**
   - Builds de produção iniciam sempre em **Produção** (`https://cliente.palmastec.com.br/erpweb-api`).
   - O seletor `Produção ↔ Homologação` só é desbloqueado quando um usuário com perfil `admin` autentica com sucesso (ou em `__DEV__`).
   - Ao alternar entre Produção e Homologação, todos os tokens no `SecureStore` e o cache do `QueryClient` são limpos obrigatoriamente antes de redirecionar para o Login.
3. **Armazenamento Seguro:**
   - Tokens JWT (`accessToken`, `refreshToken`) e configuração de biometria ficam exclusivamente em `expo-secure-store` via `src/services/storage/secureTokenStorage.ts`. Nunca use `AsyncStorage` para tokens.
4. **Design System & Numerais Tabulares:**
   - Seguir o tema claro definido em `tailwind.config.js` (`brand-600: #2563eb`, superfícies `slate-50`/`white`, semântica `emerald`/`amber`/`rose`).
   - Valores monetários, contadores e datas devem usar a classe `font-numeric` (`Inter`).
   - Linhas digitáveis, CPF/CNPJ, chaves NF-e e códigos devem usar `font-mono` (`JetBrains Mono`).
5. **Versionamento e Releases:**
   - Seguir SemVer (`MAJOR.MINOR.PATCH`) em `package.json` + `androidVersionCode` incremental via `npm run release:patch | release:minor | release:major`.
   - `releases/` mantém sempre as 2 versões mais recentes (última e penúltima) em `portal-cliente-v<MAJOR>.<MINOR>.<PATCH>-arm64.apk`, e cada build copia o APK para `/Volumes/Dev/APP PORTAL`.
   - Arquivos `*.apk`, `*.aab`, `*.ipa` e a pasta `releases/` nunca devem ser versionados no Git.
   - Nunca execute `git push` sem autorização explícita do usuário.
