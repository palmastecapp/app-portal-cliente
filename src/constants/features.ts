/**
 * Flags globais de controle de recursos e integrações do Portal do Cliente.
 */
export const FEATURES = {
  /**
   * Habilita os fluxos de checkout de pagamento online (Pix avulso e Cartão).
   * Definido como false até a conclusão da integração bancária oficial no ERP Web.
   */
  PAYMENT_GATEWAY_ENABLED: false,
  /**
   * Habilita envio automático de links de recuperação de senha e convite de 1º acesso por e-mail.
   */
  EMAIL_RECOVERY_ENABLED: true,
} as const;
