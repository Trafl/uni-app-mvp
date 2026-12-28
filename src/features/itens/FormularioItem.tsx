import { useState, type FormEvent } from 'react';
import { criarItem, type CategoriaItem } from './itens';
import { CampoMarkdown } from '../texto/CampoMarkdown';
import { CODIGOS_ATRIBUTO, DADOS } from '../fichas/regras/tabelas';

type Props = {
  // Quando informado, o item nasce na ficha; sem ele, vai para o armazém.
  personagemId?: string;
  rotuloBotao?: string;
  aoCriar: (id: string) => void;
};

// Formulário de criação de item (spec 6.2): nome, categoria e, para
// equipamento, dado da arma e bônus. O ID de 10 caracteres é gerado no cliente.
export function FormularioItem({ personagemId, rotuloBotao = 'Criar item', aoCriar }: Props) {
  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState<CategoriaItem>('item');
  const [descricao, setDescricao] = useState('');
  const [dadoArma, setDadoArma] = useState('');
  const [atributoDano, setAtributoDano] = useState('');
  const [bonus, setBonus] = useState('');
  // Troca a cada item criado: a descrição volta vazia e aberta para escrever.
  const [criados, setCriados] = useState(0);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function handleSubmit(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setSalvando(true);
    try {
      const id = await criarItem({
        nome: nome.trim(),
        descricaoMd: descricao,
        categoria,
        dadoArma: categoria === 'equipamento' ? dadoArma : undefined,
        atributoDano: categoria === 'equipamento' ? atributoDano : undefined,
        bonus: categoria === 'equipamento' ? bonus : undefined,
        personagemId,
      });
      setNome('');
      setDescricao('');
      setDadoArma('');
      setAtributoDano('');
      setBonus('');
      setCriados((total) => total + 1);
      aoCriar(id);
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : String(falha));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form className="form-item" onSubmit={handleSubmit}>
      <h3>Novo item</h3>
      <label className="campo">
        <span>Nome</span>
        <input
          type="text"
          required
          maxLength={120}
          value={nome}
          onChange={(evento) => setNome(evento.target.value)}
        />
      </label>
      <label className="campo">
        <span>Categoria</span>
        <select
          value={categoria}
          onChange={(evento) => setCategoria(evento.target.value as CategoriaItem)}
        >
          <option value="item">Item</option>
          <option value="equipamento">Equipamento</option>
        </select>
      </label>
      {categoria === 'equipamento' && (
        <div className="form-item__equipamento">
          <label className="campo">
            <span>Dado da arma</span>
            <select value={dadoArma} onChange={(evento) => setDadoArma(evento.target.value)}>
              <option value="">Sem dado</option>
              {DADOS.map((dado) => (
                <option key={dado} value={dado}>
                  {dado}
                </option>
              ))}
            </select>
          </label>
          <label className="campo">
            <span>Atributo do dano</span>
            <select value={atributoDano} onChange={(evento) => setAtributoDano(evento.target.value)}>
              <option value="">Não definido</option>
              {CODIGOS_ATRIBUTO.map((codigo) => (
                <option key={codigo} value={codigo}>
                  {codigo}
                </option>
              ))}
            </select>
          </label>
          <label className="campo">
            <span>Bônus</span>
            <input
              type="text"
              maxLength={60}
              placeholder="+25%"
              value={bonus}
              onChange={(evento) => setBonus(evento.target.value)}
            />
          </label>
        </div>
      )}
      <CampoMarkdown key={criados} valor={descricao} rotulo="Descrição">
        {(campo) => (
          <textarea
            {...campo}
            rows={3}
            value={descricao}
            onChange={(evento) => setDescricao(evento.target.value)}
          />
        )}
      </CampoMarkdown>
      <button className="botao--primario" type="submit" disabled={salvando || nome.trim() === ''}>
        {salvando ? 'Criando...' : rotuloBotao}
      </button>
      {erro && <p role="alert">{erro}</p>}
    </form>
  );
}
