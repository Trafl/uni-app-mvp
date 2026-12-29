import { Fragment, useId, useState } from 'react';
import { formatarInteiro, type EnergiaCalculada } from './calculo';
import { estagioGalaxia, planetaNovo, polaridadeGalaxia } from './galaxia';
import { BRACOS, BRILHO_RAIO, CORACAO_RAIO, ESTRELAS, FAISCAS } from './galaxiaArte';
import { variaveisGalaxia, type CoresEnergia } from './coresEnergia';
import './Energia.css';

type Props = {
  nivel: number;
  categoria: string;
  energia: EnergiaCalculada;
  polaridade?: string;
  /** Cores próprias (F16.11). Sem elas, a polaridade pinta a galáxia. */
  cores?: CoresEnergia | null;
};

const ORBITAS = 5;
// Raios de dentro para fora: a órbita 1 é a mais próxima do núcleo.
const RAIOS = [24, 38, 52, 66, 80];
// Ângulo do planeta de cada órbita, para não ficarem enfileirados.
const ANGULOS = [200, 270, 0, 135, 315];

// Nível energético como órbitas acesas em volta do núcleo (proposta D, F14.2).
// Por trás delas, a galáxia da categoria, com as cores da polaridade (F16.1).
// Com cores próprias (F16.11), a polaridade só muda o sentido do giro.
// O movimento (F16.5) mora todo no CSS; parado, o desenho é o dos ângulos acima.
export function OrbitasEnergia({ nivel, categoria, energia, polaridade = '', cores = null }: Props) {
  const acesas = Math.min(ORBITAS, Math.max(0, Math.trunc(nivel)));
  const estagio = estagioGalaxia(categoria);
  const pol = polaridadeGalaxia(polaridade);
  // Órbitas acesas antes da última subida: as que vieram depois entram com brilho.
  const [subida, setSubida] = useState({ acesas, antes: acesas });
  if (subida.acesas !== acesas) setSubida({ acesas, antes: subida.acesas });
  // Ids únicos: os degradês ficam dentro de cada desenho e herdam as cores da
  // polaridade do próprio SVG.
  const id = useId().replace(/:/g, '');
  const url = (nome: string) => `url(#${id}-${nome})`;

  return (
    <div className="orbitas-energia">
      <svg
        className={`orbitas-energia__grafico orbitas-energia__grafico--${pol}`}
        viewBox="0 0 170 170"
        role="img"
        aria-label={`Nível energético ${acesas} de ${ORBITAS}, categoria ${categoria}`}
        data-estagio={estagio}
        data-polaridade={pol}
        data-cores={cores ? 'proprias' : undefined}
        style={cores ? variaveisGalaxia(cores) : undefined}
      >
        {estagio > 0 && (
          <>
            <defs>
              <radialGradient id={`${id}-brilho`} cx="85" cy="85" r="34" gradientUnits="userSpaceOnUse">
                <stop offset="0" className="galaxia__cor-centro" stopOpacity="0.95" />
                <stop offset="0.35" className="galaxia__cor-meio" stopOpacity="0.45" />
                <stop offset="1" className="galaxia__cor-meio" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`${id}-braco`} cx="85" cy="85" r="80" gradientUnits="userSpaceOnUse">
                <stop offset="0" className="galaxia__cor-centro" />
                <stop offset="0.35" className="galaxia__cor-meio" />
                <stop offset="0.7" className="galaxia__cor-borda" />
                <stop offset="1" className="galaxia__cor-ponta" />
              </radialGradient>
              <radialGradient id={`${id}-disco`} cx="85" cy="85" r="72" gradientUnits="userSpaceOnUse">
                <stop offset="0" className="galaxia__cor-meio" stopOpacity="0.35" />
                <stop offset="0.45" className="galaxia__cor-borda" stopOpacity="0.18" />
                <stop offset="1" className="galaxia__cor-borda" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`${id}-halo`} cx="85" cy="85" r="85" gradientUnits="userSpaceOnUse">
                <stop offset="0.6" className="galaxia__cor-halo" stopOpacity="0" />
                <stop offset="0.88" className="galaxia__cor-halo" stopOpacity="0.22" />
                <stop offset="0.96" className="galaxia__cor-texto" stopOpacity="0.18" />
                <stop offset="1" className="galaxia__cor-halo" stopOpacity="0" />
              </radialGradient>
            </defs>
            <g className="orbitas-energia__galaxia" aria-hidden="true">
              {estagio >= 4 && (
                <>
                  <circle className="galaxia__halo" fill={url('halo')} cx="85" cy="85" r="84" />
                  <circle className="galaxia__halo-anel" cx="85" cy="85" r="83" />
                </>
              )}
              {estagio >= 2 && (
                <circle className={`galaxia__disco galaxia__disco--${estagio}`} fill={url('disco')} cx="85" cy="85" r="72" />
              )}
              {estagio >= 2 && (
                <g className="galaxia__giro">
                  {BRACOS[estagio as 2 | 3 | 4].map((b, i) => (
                    <path key={i} className={b.classe} fill={url('braco')} d={b.d} />
                  ))}
                  {estagio >= 3 &&
                    ESTRELAS[estagio as 3 | 4].map((e, i) => (
                      <circle key={i} className={`galaxia__estrela galaxia__estrela--${e.tom}`} cx={e.x} cy={e.y} r={e.r} />
                    ))}
                </g>
              )}
              {estagio >= 4 && (
                <g className="galaxia__faiscas">
                  {FAISCAS.map((d, i) => (
                    <path key={i} className="galaxia__faisca" d={d} />
                  ))}
                </g>
              )}
              <circle
                className={`galaxia__brilho galaxia__brilho--${estagio}`}
                fill={url('brilho')}
                cx="85"
                cy="85"
                r={BRILHO_RAIO[estagio]}
              />
            </g>
          </>
        )}
        {RAIOS.map((r, i) => (
          <Fragment key={r}>
            <circle
              className={i < acesas ? 'orbitas-energia__orbita orbitas-energia__orbita--acesa' : 'orbitas-energia__orbita'}
              cx="85"
              cy="85"
              r={r}
            />
            {i < acesas && (
              <circle
                className={`orbitas-energia__rastro orbitas-energia__ritmo--${i + 1}`}
                cx="85"
                cy="85"
                r={r}
                pathLength={100}
              />
            )}
          </Fragment>
        ))}
        <circle className="orbitas-energia__nucleo" cx="85" cy="85" r="12" />
        {estagio > 0 && (
          <circle
            className={`orbitas-energia__galaxia galaxia__coracao galaxia__coracao--${estagio}`}
            aria-hidden="true"
            cx="85"
            cy="85"
            r={CORACAO_RAIO[estagio]}
          />
        )}
        {RAIOS.slice(0, acesas).map((r, i) => {
          const a = (ANGULOS[i] * Math.PI) / 180;
          return (
            <g key={r} className={`orbitas-energia__volta orbitas-energia__ritmo--${i + 1}`}>
              <circle
                className={
                  planetaNovo(i, subida.antes, acesas)
                    ? 'orbitas-energia__planeta orbitas-energia__planeta--novo'
                    : 'orbitas-energia__planeta'
                }
                cx={85 + Math.cos(a) * r}
                cy={85 + Math.sin(a) * r}
                r="4"
                // Sem isto, o brilho voltaria ao recolher e abrir o painel.
                onAnimationEnd={() => setSubida({ acesas, antes: acesas })}
              />
            </g>
          );
        })}
      </svg>
      <div className="orbitas-energia__dados">
        <p>
          <span className="orbitas-energia__nivel">{acesas}</span> / {ORBITAS} órbitas
        </p>
        <p>
          Categoria <strong>{categoria}</strong>
        </p>
        <p>
          Teto de PM <strong>{formatarInteiro(energia.teto)}</strong>
        </p>
        <p>
          Excedente de PM <strong>{formatarInteiro(energia.excedente)}</strong>
        </p>
        {energia.excedente > 0 && (
          <p>
            Bônus na ação de energia <strong>+{energia.bonus}%</strong>
          </p>
        )}
      </div>
    </div>
  );
}
