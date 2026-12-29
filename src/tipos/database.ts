
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "atalhos_sistema": {
                  Row: {
                    "id": string,"link": string | null,"nome": string,"ordem": number,"texto_referencia": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"link"?: string | null,"nome": string,"ordem"?: number,"texto_referencia"?: string | null
                  }
                  Update: {
                    "id"?: string,"link"?: string | null,"nome"?: string,"ordem"?: number,"texto_referencia"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"atributos_personagem": {
                  Row: {
                    "codigo": Database["public"]['Enums']["codigo_atributo"],"dado": string,"personagem_id": string,"principal": boolean,"sacrificio_percentual": number,"valor": number
                  }
                  ComputedFields: never
                  Insert: {
                    "codigo": Database["public"]['Enums']["codigo_atributo"],"dado"?: string,"personagem_id": string,"principal"?: boolean,"sacrificio_percentual"?: number,"valor"?: number
                  }
                  Update: {
                    "codigo"?: Database["public"]['Enums']["codigo_atributo"],"dado"?: string,"personagem_id"?: string,"principal"?: boolean,"sacrificio_percentual"?: number,"valor"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "atributos_personagem_personagem_id_fkey"
      columns: ["personagem_id"]
isOneToOne: false
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    }
                  ]
                },"bonus_ficha": {
                  Row: {
                    "campo": string,"criado_em": string,"id": string,"nota": string,"ordem": number,"personagem_id": string,"valor": number
                  }
                  ComputedFields: never
                  Insert: {
                    "campo": string,"criado_em"?: string,"id"?: string,"nota"?: string,"ordem"?: number,"personagem_id": string,"valor": number
                  }
                  Update: {
                    "campo"?: string,"criado_em"?: string,"id"?: string,"nota"?: string,"ordem"?: number,"personagem_id"?: string,"valor"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "bonus_ficha_personagem_id_fkey"
      columns: ["personagem_id"]
isOneToOne: false
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    }
                  ]
                },"caminhos_personagem": {
                  Row: {
                    "anotacoes": string,"caminho": string,"criado_em": string,"id": string,"nivel_dominio": number,"ordem": number | null,"personagem_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "anotacoes"?: string,"caminho": string,"criado_em"?: string,"id"?: string,"nivel_dominio"?: number,"ordem"?: number | null,"personagem_id": string
                  }
                  Update: {
                    "anotacoes"?: string,"caminho"?: string,"criado_em"?: string,"id"?: string,"nivel_dominio"?: number,"ordem"?: number | null,"personagem_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "caminhos_personagem_personagem_id_fkey"
      columns: ["personagem_id"]
isOneToOne: false
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    }
                  ]
                },"campos_cabecalho": {
                  Row: {
                    "chave": string,"id": string,"ordem": number,"personagem_id": string,"valor": string | null,"visivel_ao_jogador": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "chave": string,"id"?: string,"ordem"?: number,"personagem_id": string,"valor"?: string | null,"visivel_ao_jogador"?: boolean
                  }
                  Update: {
                    "chave"?: string,"id"?: string,"ordem"?: number,"personagem_id"?: string,"valor"?: string | null,"visivel_ao_jogador"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "campos_cabecalho_personagem_id_fkey"
      columns: ["personagem_id"]
isOneToOne: false
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    }
                  ]
                },"configuracao_mesa": {
                  Row: {
                    "atualizado_em": string,"fator_extremo": number,"id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "atualizado_em"?: string,"fator_extremo"?: number,"id"?: number
                  }
                  Update: {
                    "atualizado_em"?: string,"fator_extremo"?: number,"id"?: number
                  }
                  Relationships: [
                    
                  ]
                },"conhecimentos": {
                  Row: {
                    "atualizado_em": string,"conteudo_md": string,"criado_em": string,"id": string,"personagem_id": string,"titulo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "atualizado_em"?: string,"conteudo_md"?: string,"criado_em"?: string,"id"?: string,"personagem_id": string,"titulo": string
                  }
                  Update: {
                    "atualizado_em"?: string,"conteudo_md"?: string,"criado_em"?: string,"id"?: string,"personagem_id"?: string,"titulo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "conhecimentos_personagem_id_fkey"
      columns: ["personagem_id"]
isOneToOne: false
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    }
                  ]
                },"efeitos_item": {
                  Row: {
                    "alvo": string,"conta_recursos": boolean,"criado_em": string,"id": string,"item_id": string,"ordem": number,"tipo": string,"valor": number
                  }
                  ComputedFields: never
                  Insert: {
                    "alvo": string,"conta_recursos"?: boolean,"criado_em"?: string,"id"?: string,"item_id": string,"ordem"?: number,"tipo": string,"valor": number
                  }
                  Update: {
                    "alvo"?: string,"conta_recursos"?: boolean,"criado_em"?: string,"id"?: string,"item_id"?: string,"ordem"?: number,"tipo"?: string,"valor"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "efeitos_item_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "itens"
      referencedColumns: ["id"]
    }
                  ]
                },"entradas": {
                  Row: {
                    "campos": NonNullable<Json>,"descricao_md": string,"id": string,"ordem": number,"secao_id": string,"titulo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "campos"?: NonNullable<Json>,"descricao_md"?: string,"id"?: string,"ordem"?: number,"secao_id": string,"titulo": string
                  }
                  Update: {
                    "campos"?: NonNullable<Json>,"descricao_md"?: string,"id"?: string,"ordem"?: number,"secao_id"?: string,"titulo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "entradas_secao_id_fkey"
      columns: ["secao_id"]
isOneToOne: false
      referencedRelation: "secoes"
      referencedColumns: ["id"]
    }
                  ]
                },"faccao_ligacoes": {
                  Row: {
                    "criado_em": string,"faccao_id": string,"id": string,"no_id": string | null,"personagem_id": string | null,"secreta": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"faccao_id": string,"id"?: string,"no_id"?: string | null,"personagem_id"?: string | null,"secreta"?: boolean
                  }
                  Update: {
                    "criado_em"?: string,"faccao_id"?: string,"id"?: string,"no_id"?: string | null,"personagem_id"?: string | null,"secreta"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "faccao_ligacoes_faccao_id_fkey"
      columns: ["faccao_id"]
isOneToOne: false
      referencedRelation: "faccoes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "faccao_ligacoes_no_id_fkey"
      columns: ["no_id"]
isOneToOne: false
      referencedRelation: "nos_lore"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "faccao_ligacoes_personagem_id_fkey"
      columns: ["personagem_id"]
isOneToOne: false
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    }
                  ]
                },"faccoes": {
                  Row: {
                    "cor": string,"criado_em": string,"descricao": string,"id": string,"midia_id": string | null,"nome": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cor": string,"criado_em"?: string,"descricao"?: string,"id"?: string,"midia_id"?: string | null,"nome": string
                  }
                  Update: {
                    "cor"?: string,"criado_em"?: string,"descricao"?: string,"id"?: string,"midia_id"?: string | null,"nome"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "faccoes_midia_id_fkey"
      columns: ["midia_id"]
isOneToOne: false
      referencedRelation: "midias"
      referencedColumns: ["id"]
    }
                  ]
                },"ficha_sistema": {
                  Row: {
                    "atualizado_em": string,"bases_codice": boolean,"bonus_sorte": number,"categoria_energia": string,"classe_tipo": string,"cor_bracos": string | null,"cor_brilho": string | null,"cor_nucleo": string | null,"estamina_atual": number | null,"estamina_base": number,"excedente_pm": number | null,"faccao": string | null,"hp_atual": number | null,"hp_base": number,"nivel": number,"nivel_energetico": number,"personagem_id": string,"pm_atual": number | null,"pm_base": number,"polaridade": string,"pontos_fisicos_reservados": number,"pontos_refinamento": number,"raca": string | null,"resets": number,"teto_pm": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "atualizado_em"?: string,"bases_codice"?: boolean,"bonus_sorte"?: number,"categoria_energia"?: string,"classe_tipo"?: string,"cor_bracos"?: string | null,"cor_brilho"?: string | null,"cor_nucleo"?: string | null,"estamina_atual"?: number | null,"estamina_base"?: number,"excedente_pm"?: number | null,"faccao"?: string | null,"hp_atual"?: number | null,"hp_base"?: number,"nivel"?: number,"nivel_energetico"?: number,"personagem_id": string,"pm_atual"?: number | null,"pm_base"?: number,"polaridade"?: string,"pontos_fisicos_reservados"?: number,"pontos_refinamento"?: number,"raca"?: string | null,"resets"?: number,"teto_pm"?: number | null
                  }
                  Update: {
                    "atualizado_em"?: string,"bases_codice"?: boolean,"bonus_sorte"?: number,"categoria_energia"?: string,"classe_tipo"?: string,"cor_bracos"?: string | null,"cor_brilho"?: string | null,"cor_nucleo"?: string | null,"estamina_atual"?: number | null,"estamina_base"?: number,"excedente_pm"?: number | null,"faccao"?: string | null,"hp_atual"?: number | null,"hp_base"?: number,"nivel"?: number,"nivel_energetico"?: number,"personagem_id"?: string,"pm_atual"?: number | null,"pm_base"?: number,"polaridade"?: string,"pontos_fisicos_reservados"?: number,"pontos_refinamento"?: number,"raca"?: string | null,"resets"?: number,"teto_pm"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ficha_sistema_personagem_id_fkey"
      columns: ["personagem_id"]
isOneToOne: true
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    }
                  ]
                },"fichas_versoes": {
                  Row: {
                    "conteudo": NonNullable<Json>,"criado_em": string,"id": string,"nome": string | null,"personagem_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "conteudo": NonNullable<Json>,"criado_em"?: string,"id"?: string,"nome"?: string | null,"personagem_id": string
                  }
                  Update: {
                    "conteudo"?: NonNullable<Json>,"criado_em"?: string,"id"?: string,"nome"?: string | null,"personagem_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fichas_versoes_personagem_id_fkey"
      columns: ["personagem_id"]
isOneToOne: false
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    }
                  ]
                },"guia_itens": {
                  Row: {
                    "feito": boolean,"id": string,"ordem": number,"secao_id": string,"texto": string
                  }
                  ComputedFields: never
                  Insert: {
                    "feito"?: boolean,"id"?: string,"ordem"?: number,"secao_id": string,"texto": string
                  }
                  Update: {
                    "feito"?: boolean,"id"?: string,"ordem"?: number,"secao_id"?: string,"texto"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "guia_itens_secao_id_fkey"
      columns: ["secao_id"]
isOneToOne: false
      referencedRelation: "guia_secoes"
      referencedColumns: ["id"]
    }
                  ]
                },"guia_secoes": {
                  Row: {
                    "conteudo_md": string,"guia_id": string,"id": string,"ordem": number,"tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "conteudo_md"?: string,"guia_id": string,"id"?: string,"ordem"?: number,"tipo": string
                  }
                  Update: {
                    "conteudo_md"?: string,"guia_id"?: string,"id"?: string,"ordem"?: number,"tipo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "guia_secoes_guia_id_fkey"
      columns: ["guia_id"]
isOneToOne: false
      referencedRelation: "guias_sessao"
      referencedColumns: ["id"]
    }
                  ]
                },"guias_sessao": {
                  Row: {
                    "aviso_data": string | null,"aviso_em": string | null,"aviso_hora": string | null,"aviso_mudanca_em": string | null,"conteudo_md": string,"criado_em": string,"data": string | null,"hora": string | null,"id": string,"lembrete_em": string | null,"lembrete_horas": number,"lembrete_sai_em": string | null,"titulo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aviso_data"?: string | null,"aviso_em"?: string | null,"aviso_hora"?: string | null,"aviso_mudanca_em"?: string | null,"conteudo_md"?: string,"criado_em"?: string,"data"?: string | null,"hora"?: string | null,"id"?: string,"lembrete_em"?: string | null,"lembrete_horas"?: number,"lembrete_sai_em"?: string | null,"titulo": string
                  }
                  Update: {
                    "aviso_data"?: string | null,"aviso_em"?: string | null,"aviso_hora"?: string | null,"aviso_mudanca_em"?: string | null,"conteudo_md"?: string,"criado_em"?: string,"data"?: string | null,"hora"?: string | null,"id"?: string,"lembrete_em"?: string | null,"lembrete_horas"?: number,"lembrete_sai_em"?: string | null,"titulo"?: string
                  }
                  Relationships: [
                    
                  ]
                },"imagens_personagem": {
                  Row: {
                    "id": string,"midia_id": string,"papel": string,"personagem_id": string,"visivel_ao_jogador": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"midia_id": string,"papel": string,"personagem_id": string,"visivel_ao_jogador"?: boolean
                  }
                  Update: {
                    "id"?: string,"midia_id"?: string,"papel"?: string,"personagem_id"?: string,"visivel_ao_jogador"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "imagens_personagem_midia_id_fkey"
      columns: ["midia_id"]
isOneToOne: false
      referencedRelation: "midias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "imagens_personagem_personagem_id_fkey"
      columns: ["personagem_id"]
isOneToOne: false
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    }
                  ]
                },"inscricoes_push": {
                  Row: {
                    "chave_auth": string,"chave_p256dh": string,"criado_em": string,"endpoint": string,"id": string,"usuario_email": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chave_auth": string,"chave_p256dh": string,"criado_em"?: string,"endpoint": string,"id"?: string,"usuario_email": string
                  }
                  Update: {
                    "chave_auth"?: string,"chave_p256dh"?: string,"criado_em"?: string,"endpoint"?: string,"id"?: string,"usuario_email"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "inscricoes_push_usuario_email_fkey"
      columns: ["usuario_email"]
isOneToOne: false
      referencedRelation: "usuarios_autorizados"
      referencedColumns: ["email"]
    }
                  ]
                },"itens": {
                  Row: {
                    "ativo": boolean,"atributo_dano": string | null,"bonus": string,"categoria": string,"criado_em": string,"dado_arma": string | null,"descricao_md": string,"id": string,"midia_id": string | null,"nome": string,"personagem_id": string | null,"visivel_ao_jogador": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "ativo"?: boolean,"atributo_dano"?: string | null,"bonus"?: string,"categoria"?: string,"criado_em"?: string,"dado_arma"?: string | null,"descricao_md"?: string,"id": string,"midia_id"?: string | null,"nome": string,"personagem_id"?: string | null,"visivel_ao_jogador"?: boolean
                  }
                  Update: {
                    "ativo"?: boolean,"atributo_dano"?: string | null,"bonus"?: string,"categoria"?: string,"criado_em"?: string,"dado_arma"?: string | null,"descricao_md"?: string,"id"?: string,"midia_id"?: string | null,"nome"?: string,"personagem_id"?: string | null,"visivel_ao_jogador"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "itens_midia_id_fkey"
      columns: ["midia_id"]
isOneToOne: false
      referencedRelation: "midias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "itens_personagem_id_fkey"
      columns: ["personagem_id"]
isOneToOne: false
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    }
                  ]
                },"liberacoes_lore": {
                  Row: {
                    "modo": Database["public"]['Enums']["modo_liberacao"],"no_id": string,"personagem_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "modo": Database["public"]['Enums']["modo_liberacao"],"no_id": string,"personagem_id": string
                  }
                  Update: {
                    "modo"?: Database["public"]['Enums']["modo_liberacao"],"no_id"?: string,"personagem_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "liberacoes_lore_no_id_fkey"
      columns: ["no_id"]
isOneToOne: false
      referencedRelation: "nos_lore"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "liberacoes_lore_personagem_id_fkey"
      columns: ["personagem_id"]
isOneToOne: false
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    }
                  ]
                },"liberacoes_pc": {
                  Row: {
                    "anotacoes": boolean,"atributos": boolean,"atualizado_em": string,"criado_em": string,"imagens": boolean,"itens": boolean,"jogador_email": string,"maestrias": boolean,"nivel_ameaca": boolean,"nome": boolean,"pericias": boolean,"personagem_id": string,"secoes": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "anotacoes"?: boolean,"atributos"?: boolean,"atualizado_em"?: string,"criado_em"?: string,"imagens"?: boolean,"itens"?: boolean,"jogador_email": string,"maestrias"?: boolean,"nivel_ameaca"?: boolean,"nome"?: boolean,"pericias"?: boolean,"personagem_id": string,"secoes"?: boolean
                  }
                  Update: {
                    "anotacoes"?: boolean,"atributos"?: boolean,"atualizado_em"?: string,"criado_em"?: string,"imagens"?: boolean,"itens"?: boolean,"jogador_email"?: string,"maestrias"?: boolean,"nivel_ameaca"?: boolean,"nome"?: boolean,"pericias"?: boolean,"personagem_id"?: string,"secoes"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "liberacoes_pc_jogador_email_fkey"
      columns: ["jogador_email"]
isOneToOne: false
      referencedRelation: "usuarios_autorizados"
      referencedColumns: ["email"]
    },{
      foreignKeyName: "liberacoes_pc_personagem_id_fkey"
      columns: ["personagem_id"]
isOneToOne: false
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    }
                  ]
                },"links": {
                  Row: {
                    "destino_id": string,"destino_tipo": string,"origem_id": string,"origem_tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "destino_id": string,"destino_tipo": string,"origem_id": string,"origem_tipo": string
                  }
                  Update: {
                    "destino_id"?: string,"destino_tipo"?: string,"origem_id"?: string,"origem_tipo"?: string
                  }
                  Relationships: [
                    
                  ]
                },"maestrias_personagem": {
                  Row: {
                    "acoes_extras": number,"atributo": Database["public"]['Enums']["codigo_atributo"],"criado_em": string,"efeito_md": string,"id": string,"nivel": number,"nome": string,"ordem": number | null,"personagem_id": string,"pontos": number,"raridade": string,"tipo": string,"visivel_ao_jogador": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "acoes_extras"?: number,"atributo": Database["public"]['Enums']["codigo_atributo"],"criado_em"?: string,"efeito_md"?: string,"id"?: string,"nivel"?: number,"nome": string,"ordem"?: number | null,"personagem_id": string,"pontos"?: number,"raridade"?: string,"tipo"?: string,"visivel_ao_jogador"?: boolean
                  }
                  Update: {
                    "acoes_extras"?: number,"atributo"?: Database["public"]['Enums']["codigo_atributo"],"criado_em"?: string,"efeito_md"?: string,"id"?: string,"nivel"?: number,"nome"?: string,"ordem"?: number | null,"personagem_id"?: string,"pontos"?: number,"raridade"?: string,"tipo"?: string,"visivel_ao_jogador"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "maestrias_personagem_personagem_id_fkey"
      columns: ["personagem_id"]
isOneToOne: false
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    }
                  ]
                },"mensagens_chat": {
                  Row: {
                    "autor": string,"em": string,"id": string,"morto": boolean,"nome": string,"texto": string
                  }
                  ComputedFields: never
                  Insert: {
                    "autor": string,"em"?: string,"id": string,"morto"?: boolean,"nome": string,"texto": string
                  }
                  Update: {
                    "autor"?: string,"em"?: string,"id"?: string,"morto"?: boolean,"nome"?: string,"texto"?: string
                  }
                  Relationships: []
                },"midia_referencias": {
                  Row: {
                    "midia_id": string,"origem_id": string,"origem_tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "midia_id": string,"origem_id": string,"origem_tipo": string
                  }
                  Update: {
                    "midia_id"?: string,"origem_id"?: string,"origem_tipo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "midia_referencias_midia_id_fkey"
      columns: ["midia_id"]
isOneToOne: false
      referencedRelation: "midias"
      referencedColumns: ["id"]
    }
                  ]
                },"midias": {
                  Row: {
                    "altura": number,"bucket_id": string,"bytes": number,"caminho_miniatura": string | null,"caminho_storage": string,"enviado_em": string,"enviado_por": string | null,"etiquetas": (string)[],"hash_conteudo": string,"id": string,"largura": number,"nome": string,"pixel_art_compartilhada": boolean,"tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "altura": number,"bucket_id"?: string,"bytes": number,"caminho_miniatura"?: string | null,"caminho_storage": string,"enviado_em"?: string,"enviado_por"?: string | null,"etiquetas": (string)[],"hash_conteudo": string,"id"?: string,"largura": number,"nome": string,"pixel_art_compartilhada"?: boolean,"tipo": string
                  }
                  Update: {
                    "altura"?: number,"bucket_id"?: string,"bytes"?: number,"caminho_miniatura"?: string | null,"caminho_storage"?: string,"enviado_em"?: string,"enviado_por"?: string | null,"etiquetas"?: (string)[],"hash_conteudo"?: string,"id"?: string,"largura"?: number,"nome"?: string,"pixel_art_compartilhada"?: boolean,"tipo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "midias_enviado_por_fkey"
      columns: ["enviado_por"]
isOneToOne: false
      referencedRelation: "usuarios_autorizados"
      referencedColumns: ["email"]
    }
                  ]
                },"nos_lore": {
                  Row: {
                    "ano_mundo": number | null,"conteudo_md": string,"criado_em": string,"id": string,"midia_id": string | null,"ordem": number,"pai_id": string | null,"posicao_ano": number | null,"texto_data": string | null,"tipo": Database["public"]['Enums']["tipo_no_lore"],"titulo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ano_mundo"?: number | null,"conteudo_md"?: string,"criado_em"?: string,"id"?: string,"midia_id"?: string | null,"ordem"?: number,"pai_id"?: string | null,"posicao_ano"?: number | null,"texto_data"?: string | null,"tipo": Database["public"]['Enums']["tipo_no_lore"],"titulo": string
                  }
                  Update: {
                    "ano_mundo"?: number | null,"conteudo_md"?: string,"criado_em"?: string,"id"?: string,"midia_id"?: string | null,"ordem"?: number,"pai_id"?: string | null,"posicao_ano"?: number | null,"texto_data"?: string | null,"tipo"?: Database["public"]['Enums']["tipo_no_lore"],"titulo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "nos_lore_midia_id_fkey"
      columns: ["midia_id"]
isOneToOne: false
      referencedRelation: "midias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "nos_lore_pai_id_fkey"
      columns: ["pai_id"]
isOneToOne: false
      referencedRelation: "nos_lore"
      referencedColumns: ["id"]
    }
                  ]
                },"notas_mestre": {
                  Row: {
                    "personagem_id": string,"texto_md": string
                  }
                  ComputedFields: never
                  Insert: {
                    "personagem_id": string,"texto_md"?: string
                  }
                  Update: {
                    "personagem_id"?: string,"texto_md"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notas_mestre_personagem_id_fkey"
      columns: ["personagem_id"]
isOneToOne: true
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    }
                  ]
                },"pdfs_sistema": {
                  Row: {
                    "bucket_id": string,"bytes": number,"caminho_storage": string,"enviado_em": string,"id": string,"nome": string,"ordem": number
                  }
                  ComputedFields: never
                  Insert: {
                    "bucket_id"?: string,"bytes": number,"caminho_storage": string,"enviado_em"?: string,"id"?: string,"nome": string,"ordem"?: number
                  }
                  Update: {
                    "bucket_id"?: string,"bytes"?: number,"caminho_storage"?: string,"enviado_em"?: string,"id"?: string,"nome"?: string,"ordem"?: number
                  }
                  Relationships: [
                    
                  ]
                },"pendencias_mestre": {
                  Row: {
                    "criado_em": string,"decisao": string | null,"id": string,"personagem_id": string,"resolvido_em": string | null,"tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"decisao"?: string | null,"id"?: string,"personagem_id": string,"resolvido_em"?: string | null,"tipo": string
                  }
                  Update: {
                    "criado_em"?: string,"decisao"?: string | null,"id"?: string,"personagem_id"?: string,"resolvido_em"?: string | null,"tipo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pendencias_mestre_personagem_id_fkey"
      columns: ["personagem_id"]
isOneToOne: false
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    }
                  ]
                },"pericias_personagem": {
                  Row: {
                    "atributo": Database["public"]['Enums']["codigo_atributo"] | null,"criado_em": string,"custo": string,"efeito_md": string,"id": string,"nivel": number | null,"nome": string,"ordem": number | null,"personagem_id": string,"visivel_ao_jogador": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "atributo"?: Database["public"]['Enums']["codigo_atributo"] | null,"criado_em"?: string,"custo"?: string,"efeito_md"?: string,"id"?: string,"nivel"?: number | null,"nome": string,"ordem"?: number | null,"personagem_id": string,"visivel_ao_jogador"?: boolean
                  }
                  Update: {
                    "atributo"?: Database["public"]['Enums']["codigo_atributo"] | null,"criado_em"?: string,"custo"?: string,"efeito_md"?: string,"id"?: string,"nivel"?: number | null,"nome"?: string,"ordem"?: number | null,"personagem_id"?: string,"visivel_ao_jogador"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "pericias_personagem_personagem_id_fkey"
      columns: ["personagem_id"]
isOneToOne: false
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    }
                  ]
                },"personagens": {
                  Row: {
                    "ativo": boolean,"atributos_liberados_ao_jogador": boolean,"criado_em": string,"divisao_alvos": string[],"divisao_dono_estamina": number | null,"divisao_dono_hp": number | null,"divisao_dono_pm": number | null,"divisao_familiar_estamina": number | null,"divisao_familiar_hp": number | null,"divisao_familiar_pm": number | null,"divisao_ligada": boolean,"divisao_porcentagem": number,"divisao_sentido": string,"dono_email": string | null,"id": string,"liberado_ao_jogador": boolean,"nivel_ameaca_liberado": boolean,"nome": string,"tipo": Database["public"]['Enums']["tipo_personagem"],"vinculado_a_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "ativo"?: boolean,"atributos_liberados_ao_jogador"?: boolean,"criado_em"?: string,"divisao_alvos"?: string[],"divisao_dono_estamina"?: number | null,"divisao_dono_hp"?: number | null,"divisao_dono_pm"?: number | null,"divisao_familiar_estamina"?: number | null,"divisao_familiar_hp"?: number | null,"divisao_familiar_pm"?: number | null,"divisao_ligada"?: boolean,"divisao_porcentagem"?: number,"divisao_sentido"?: string,"dono_email"?: string | null,"id"?: string,"liberado_ao_jogador"?: boolean,"nivel_ameaca_liberado"?: boolean,"nome": string,"tipo": Database["public"]['Enums']["tipo_personagem"],"vinculado_a_id"?: string | null
                  }
                  Update: {
                    "ativo"?: boolean,"atributos_liberados_ao_jogador"?: boolean,"criado_em"?: string,"divisao_alvos"?: string[],"divisao_dono_estamina"?: number | null,"divisao_dono_hp"?: number | null,"divisao_dono_pm"?: number | null,"divisao_familiar_estamina"?: number | null,"divisao_familiar_hp"?: number | null,"divisao_familiar_pm"?: number | null,"divisao_ligada"?: boolean,"divisao_porcentagem"?: number,"divisao_sentido"?: string,"dono_email"?: string | null,"id"?: string,"liberado_ao_jogador"?: boolean,"nivel_ameaca_liberado"?: boolean,"nome"?: string,"tipo"?: Database["public"]['Enums']["tipo_personagem"],"vinculado_a_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "personagens_dono_email_fkey"
      columns: ["dono_email"]
isOneToOne: false
      referencedRelation: "usuarios_autorizados"
      referencedColumns: ["email"]
    },{
      foreignKeyName: "personagens_vinculado_a_id_fkey"
      columns: ["vinculado_a_id"]
isOneToOne: false
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    }
                  ]
                },"preferencias_layout": {
                  Row: {
                    "aba": string,"atualizado_em": string,"layout": NonNullable<Json>,"personagem_id": string,"usuario_email": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aba": string,"atualizado_em"?: string,"layout"?: NonNullable<Json>,"personagem_id": string,"usuario_email": string
                  }
                  Update: {
                    "aba"?: string,"atualizado_em"?: string,"layout"?: NonNullable<Json>,"personagem_id"?: string,"usuario_email"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "preferencias_layout_personagem_id_fkey"
      columns: ["personagem_id"]
isOneToOne: false
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "preferencias_layout_usuario_email_fkey"
      columns: ["usuario_email"]
isOneToOne: false
      referencedRelation: "usuarios_autorizados"
      referencedColumns: ["email"]
    }
                  ]
                },"preferencias_usuario": {
                  Row: {
                    "email": string,"era": string,"modo_sobrio": boolean,"notificacoes_chat": boolean,"notificacoes_familiar": boolean,"notificacoes_lembrete": boolean,"notificacoes_sessao": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "email": string,"era"?: string,"modo_sobrio"?: boolean,"notificacoes_chat"?: boolean,"notificacoes_familiar"?: boolean,"notificacoes_lembrete"?: boolean,"notificacoes_sessao"?: boolean
                  }
                  Update: {
                    "email"?: string,"era"?: string,"modo_sobrio"?: boolean,"notificacoes_chat"?: boolean,"notificacoes_familiar"?: boolean,"notificacoes_lembrete"?: boolean,"notificacoes_sessao"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "preferencias_usuario_email_fkey"
      columns: ["email"]
isOneToOne: true
      referencedRelation: "usuarios_autorizados"
      referencedColumns: ["email"]
    }
                  ]
                },"relacoes": {
                  Row: {
                    "afinidade": number,"alvo_id": string,"id": string,"nota_curta": string | null,"personagem_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "afinidade": number,"alvo_id": string,"id"?: string,"nota_curta"?: string | null,"personagem_id": string
                  }
                  Update: {
                    "afinidade"?: number,"alvo_id"?: string,"id"?: string,"nota_curta"?: string | null,"personagem_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "relacoes_alvo_id_fkey"
      columns: ["alvo_id"]
isOneToOne: false
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "relacoes_personagem_id_fkey"
      columns: ["personagem_id"]
isOneToOne: false
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    }
                  ]
                },"secoes": {
                  Row: {
                    "id": string,"nome": string,"ordem": number,"personagem_id": string,"visivel_ao_jogador": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"nome": string,"ordem"?: number,"personagem_id": string,"visivel_ao_jogador"?: boolean
                  }
                  Update: {
                    "id"?: string,"nome"?: string,"ordem"?: number,"personagem_id"?: string,"visivel_ao_jogador"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "secoes_personagem_id_fkey"
      columns: ["personagem_id"]
isOneToOne: false
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    }
                  ]
                },"textos_personagem": {
                  Row: {
                    "atualizado_em": string,"personagem_id": string,"texto_md": string,"tipo": string,"visivel_ao_jogador": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "atualizado_em"?: string,"personagem_id": string,"texto_md"?: string,"tipo": string,"visivel_ao_jogador"?: boolean
                  }
                  Update: {
                    "atualizado_em"?: string,"personagem_id"?: string,"texto_md"?: string,"tipo"?: string,"visivel_ao_jogador"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "textos_personagem_personagem_id_fkey"
      columns: ["personagem_id"]
isOneToOne: false
      referencedRelation: "personagens"
      referencedColumns: ["id"]
    }
                  ]
                },"usuarios_autorizados": {
                  Row: {
                    "criado_em": string,"email": string,"papel": Database["public"]['Enums']["papel_usuario"]
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"email": string,"papel": Database["public"]['Enums']["papel_usuario"]
                  }
                  Update: {
                    "criado_em"?: string,"email"?: string,"papel"?: Database["public"]['Enums']["papel_usuario"]
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "ajustar_recurso_familiar":
{ Args: { "p_familiar": string,"p_recurso": string,"p_valor": number }; Returns: undefined
                           },
"alvo_visivel":
{ Args: { "p_alvo": string }; Returns: boolean
                           },
"apagar_midia":
{ Args: { "p_midia": string }; Returns: string
                           },
"apagar_pc":
{ Args: { "p_personagem": string }; Returns: number
                           },
"apagar_pasta":
{ Args: { "p_destino"?: string,"p_pasta": string }; Returns: number
                           },
"as_":
{ Args: { "p_email": string }; Returns: undefined
                           },
"autor_do_chat":
{ Args: { "p_email": string }; Returns: { "mestre": boolean,"nome": string | null }[]
                           },
"aviso_de_familiar":
{ Args: { "p_familiar": string }; Returns: { "familiar": string,"personagem": string }[]
                           },
"check_":
{ Args: { "p_cond": boolean,"p_msg": string }; Returns: undefined
                           },
"como_postgres":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"criar_familiar":
{ Args: { "p_afinidade": number,"p_nome": string,"p_nota"?: string,"p_vinculado_a": string }; Returns: string
                           },
"decidir_pendencia_itens":
{ Args: { "p_decisao": string,"p_pendencia": string }; Returns: undefined
                           },
"desarquivar_pc":
{ Args: { "p_personagem": string }; Returns: undefined
                           },
"desfazer_vinculo":
{ Args: { "p_personagem": string }; Returns: undefined
                           },
"destinatarios_push":
{ Args: { "p_assunto": string,"p_familiar"?: string,"p_remetente"?: string }; Returns: { "chave_auth": string,"chave_p256dh": string,"endpoint": string,"id": string }[]
                           },
"devolver_lembrete":
{ Args: { "p_guia": string,"p_reservado_em": string }; Returns: undefined
                           },
"devolver_item":
{ Args: { "p_item": string }; Returns: undefined
                           },
"eh_dono":
{ Args: { "p_personagem": string }; Returns: boolean
                           },
"eh_familiar_meu":
{ Args: { "p_personagem": string }; Returns: boolean
                           },
"eh_mestre":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"email_atual":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"entregar_item":
{ Args: { "p_destino": string,"p_item": string }; Returns: undefined
                           },
"enviar_mensagem_chat":
{ Args: { "p_id": string,"p_texto": string }; Returns: { "autor": string,"em": string,"id": string,"morto": boolean,"nome": string,"texto": string }
                           },
"enviar_aviso_realtime":
{ Args: { "p_evento": string,"p_payload": Json,"p_topico": string }; Returns: undefined
                           },
"espaco_usado_banco":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"espaco_usado_storage":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"nivel_ameaca":
{ Args: { "p_alvo": string,"p_referencia"?: string }; Returns: number
                           },
"usos_das_imagens":
{ Args: Record<PropertyKey, never>; Returns: {
              "midia_id": string,"usos": Json
            }[]
                           },
"importar_ficha":
{ Args: { "p_ficha": Json }; Returns: string
                           },
"divisao_recebida":
{ Args: { "p_personagem": string }; Returns: { "alvo": string,"de_id": string | null,"de_nome": string | null,"valor": number }[]
                           },
"gravar_maximos_divisao":
{ Args: { "p_estamina": number,"p_hp": number,"p_personagem": string,"p_pm": number }; Returns: boolean
                           },
"proxima_sessao":
{ Args: Record<PropertyKey, never>; Returns: { "data": string,"hora": string,"titulo": string }[]
                           },
"disparar_lembretes":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"reservar_lembretes":
{ Args: { "p_chave": string }; Returns: { "data": string,"hora": string,"id": string,"lembrete_em": string,"titulo": string }[]
                           },
"registrar_aviso_sessao":
{ Args: { "p_data": string,"p_guia": string,"p_hora": string,"p_mudanca": boolean,"p_titulo": string }; Returns: { "data": string,"hora": string,"titulo": string }[]
                           },
"salvar_divisao":
{ Args: { "p_alvos": string[],"p_familiar": string,"p_ligada": boolean,"p_porcentagem": number,"p_sentido": string }; Returns: undefined
                           },
"ligar_familiar":
{ Args: { "p_afinidade": number,"p_nota"?: string,"p_personagem": string,"p_vinculado_a": string }; Returns: undefined
                           },
"marcar_morte_pc":
{ Args: { "p_personagem": string }; Returns: string
                           },
"marcar_morte_pc_com_itens":
{ Args: { "p_itens"?: string,"p_personagem": string }; Returns: number
                           },
"midia_visivel":
{ Args: { "p_midia": string }; Returns: boolean
                           },
"no_liberado_para_mim":
{ Args: { "p_no": string }; Returns: boolean
                           },
"nos_da_subarvore":
{ Args: { "p_no": string }; Returns: string[]
                           },
"npc_liberado":
{ Args: { "p_personagem": string }; Returns: boolean
                           },
"pc_arquivado":
{ Args: { "p_personagem": string }; Returns: boolean
                           },
"pc_ativo":
{ Args: { "p_personagem": string }; Returns: boolean
                           },
"pc_liberado":
{ Args: { "p_parte": string,"p_personagem": string }; Returns: boolean
                           },
"pode_editar_ficha":
{ Args: { "p_personagem": string }; Returns: boolean
                           },
"pode_escrever_origem":
{ Args: { "p_id": string,"p_tipo": string }; Returns: boolean
                           },
"pode_linkar_destino":
{ Args: { "p_id": string,"p_tipo": string }; Returns: boolean
                           },
"poder_total":
{ Args: { "p_personagem": string }; Returns: number
                           },
"reivindicar_item":
{ Args: { "p_item": string,"p_personagem": string }; Returns: undefined
                           },
"relacao_de_vinculo":
{ Args: { "p_alvo": string,"p_personagem": string }; Returns: boolean
                           },
"resolver_link":
{ Args: { "p_id": string,"p_tipo": string }; Returns: Json
                           },
"restaurar_versao":
{ Args: { "p_versao": string }; Returns: undefined
                           },
"retirar_item":
{ Args: { "p_item": string }; Returns: undefined
                           },
"salvar_versao":
{ Args: { "p_nome"?: string,"p_personagem": string }; Returns: string
                           },
"sincronizar_referencias_midia":
{ Args: { "p_midia_ids": (string)[],"p_origem_id": string,"p_origem_tipo": string }; Returns: undefined
                           },
"t_erro":
{ Args: { "p_sql": string }; Returns: boolean
                           },
"transferir_item":
{ Args: { "p_destino": string,"p_item": string }; Returns: undefined
                           },
"vinculos_visiveis":
{ Args: Record<PropertyKey, never>; Returns: { "divisao_alvos": string[],"divisao_ligada": boolean,"divisao_porcentagem": number,"divisao_sentido": string,"personagem_id": string,"vinculado_a_id": string }[]
                           }
          }
          Enums: {
            "codigo_atributo": "FOR"|"CON"|"DES"|"AGI"|"INT"|"VON"|"PER"|"CAR","modo_liberacao": "recursivo"|"so_no","papel_usuario": "mestre"|"jogador","tipo_no_lore": "pasta"|"documento","tipo_personagem": "PC"|"NPC"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "codigo_atributo": ["FOR", "CON", "DES", "AGI", "INT", "VON", "PER", "CAR"],"modo_liberacao": ["recursivo", "so_no"],"papel_usuario": ["mestre", "jogador"],"tipo_no_lore": ["pasta", "documento"],"tipo_personagem": ["PC", "NPC"]
          }
        }
} as const
