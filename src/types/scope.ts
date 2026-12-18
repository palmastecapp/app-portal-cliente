export interface ScopeClientItem {
  id?: string;
  codigo: number | string;
  nome: string;
  fantasia?: string | null;
  cpfCnpj?: string | null;
  cnpjCpf?: string | null;
  cidade?: string | null;
  uf?: string | null;
  grupoId?: number | null;
  grupoNome?: string | null;
}

export interface ScopeGroupMemberItem {
  codigo: number | string;
  nome: string;
  fantasia?: string | null;
  cpfCnpj?: string | null;
  cidade?: string | null;
  uf?: string | null;
}

export interface ScopeGroupItem {
  codigo: number | string;
  nome: string;
  totalClientes?: number;
  clientes?: ScopeGroupMemberItem[];
}
