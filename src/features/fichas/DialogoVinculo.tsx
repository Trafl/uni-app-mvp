import { useState } from 'react';
import { avisarFamiliar } from '../notificacoes/envio';
import { DialogoConfirmacao } from '../../ui/DialogoConfirmacao';
import { SeletorPersonagem } from '../../ui/SeletorPersonagem';
import { Coracoes } from './Coracoes';
import { SelectAfinidade } from './FamiliarCartao';
import {
  criarFamiliar,
  ligarFamiliar,
  opcoesDeDono,
  opcoesSemVinculo,
  tipoNoVinculo,
  type FamiliarMestre,
  type PersonagemDoVinculo,
  type Vinculos,
} from './familiares';
import './Familiares.css';

export type PedidoVinculo = { acao: 'novo' } | { acao: 'ligar' } | { acao: 'passar'; familiar: FamiliarMestre };

type Props = {
  pedido: PedidoVinculo;
  personagens: readonly PersonagemDoVinculo[];
  vinculos: Vinculos;
  onFechar: () => void;
  onConcluir: (mensagem: string) => void;
};

const CONFIRMAR = { novo: 'Criar e ligar', ligar: 'Ligar', passar: 'Passar vínculo' };

// Criar um familiar, ligar quem já existe ou passar o vínculo: o mesmo diálogo,
// com campos diferentes (modelo familiares-mestre.html).
export function DialogoVinculo({ pedido, personagens, vinculos, onFechar, onConcluir }: Props) {
  const [nome, setNome] = useState('');
  const [personagemId, setPersonagemId] = useState('');
  const [donoId, setDonoId] = useState('');
  const passando = pedido.acao === 'passar' ? pedido.familiar : null;
  const [nota, setNota] = useState(passando?.nota ?? '');
  const [afinidade, setAfinidade] = useState(String(passando?.afinidade ?? 5));

  const familiarId = passando?.id ?? (personagemId || undefined);
  const temFamiliares = passando !== null && [...vinculos.values()].includes(passando.id);
  const titulo =
    pedido.acao === 'novo'
      ? 'Novo familiar'
      : passando
        ? `Passar o vínculo de ${passando.nome}`
        : 'Ligar personagem';

  function escolherPersonagem(id: string) {
    setPersonagemId(id);
    // Quem já estava escolhido como dono pode deixar de valer.
    if (id && !opcoesDeDono(personagens, vinculos, id).some((opcao) => opcao.id === donoId)) setDonoId('');
  }

  async function confirmar() {
    const nomeNovo = nome.trim();
    if (pedido.acao === 'novo' && !nomeNovo) throw new Error('Escreva o nome do familiar.');
    if (pedido.acao === 'ligar' && !personagemId) throw new Error('Escolha o personagem na lista.');
    const dono = personagens.find((p) => p.id === donoId);
    if (!dono) throw new Error('Escolha na lista a quem ligar.');

    const dados = { donoId, afinidade: Number(afinidade), nota };
    // O jogador do PC recebe o aviso no celular, sem segurar o diálogo (F17.10).
    const avisar = (id: string) => {
      if (dono.tipo === 'PC') void avisarFamiliar(id);
    };
    if (pedido.acao === 'novo') {
      avisar(await criarFamiliar(nomeNovo, dados));
      onConcluir(`${nomeNovo} agora é familiar de ${dono.nome}.`);
    } else if (passando) {
      await ligarFamiliar(passando.id, dados);
      avisar(passando.id);
      onConcluir(`${passando.nome} agora está ligado a ${dono.nome}.`);
    } else {
      await ligarFamiliar(personagemId, dados);
      avisar(personagemId);
      onConcluir(`${personagens.find((p) => p.id === personagemId)?.nome} agora é familiar de ${dono.nome}.`);
    }
  }

  return (
    <DialogoConfirmacao
      aberto
      formulario
      titulo={titulo}
      rotuloConfirmar={CONFIRMAR[pedido.acao]}
      rotuloOcupado="Salvando..."
      perigo={false}
      onConfirmar={confirmar}
      onFechar={onFechar}
    >
      <div className="dialogo-vinculo">
        {passando && (
          <p className="texto-suave">
            Hoje: ligado a {passando.dono.nome} ({tipoNoVinculo(passando.dono, vinculos)}).
            {temFamiliares && ` Quem está ligado a ${passando.nome} continua ligado.`}
          </p>
        )}
        {pedido.acao === 'novo' && (
          <label className="campo">
            <span>Nome do familiar</span>
            <input type="text" autoComplete="off" value={nome} onChange={(evento) => setNome(evento.target.value)} />
          </label>
        )}
        {pedido.acao === 'ligar' && (
          <SeletorPersonagem
            rotulo="Personagem"
            opcoes={opcoesSemVinculo(personagens, vinculos)}
            valor={personagemId}
            onMudar={escolherPersonagem}
          />
        )}
        <SeletorPersonagem
          rotulo={passando ? 'Passar para' : 'Ligar a'}
          opcoes={opcoesDeDono(personagens, vinculos, familiarId)}
          valor={donoId}
          onMudar={setDonoId}
        />
        <label className="campo">
          <span>Nota do vínculo</span>
          <input
            type="text"
            autoComplete="off"
            placeholder="Pacto de sangue"
            value={nota}
            onChange={(evento) => setNota(evento.target.value)}
          />
        </label>
        <div className="dialogo-vinculo__afinidade vinculo">
          <label className="campo">
            <span>Afinidade inicial (1 a 10)</span>
            <SelectAfinidade valor={afinidade} onMudar={setAfinidade} />
          </label>
          <Coracoes afinidade={Number(afinidade)} tamanho={24} />
        </div>
      </div>
    </DialogoConfirmacao>
  );
}
