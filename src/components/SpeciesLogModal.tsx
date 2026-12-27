import React from 'react';
import { Eye, Flashlight, X } from 'lucide-react';
import { SpawnedSpeciesInstance } from '../types/dive';
import { Translations, formatSpeciesForT } from '../i18n/translations';

interface SpeciesLogModalProps {
  t: Translations;
  speciesList: SpawnedSpeciesInstance[];
  selected: SpawnedSpeciesInstance | null;
  onClose: () => void;
  onSelect: (inst: SpawnedSpeciesInstance) => void;
}

export const SpeciesLogModal: React.FC<SpeciesLogModalProps> = ({
  t,
  speciesList,
  selected,
  onClose,
  onSelect,
}) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{t.speciesLogTitle}</h3>
          <button type="button" className="icon-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {selected && (
          <div className="species-spotlight">
            <div className="spotlight-top">
              <div>
                <h4>{formatSpeciesForT(selected.species.commonName, t)}</h4>
                <em>{selected.species.scientificName}</em>
              </div>
              <span
                className="color-dot"
                style={{ backgroundColor: selected.species.colorHex }}
              />
            </div>
            <p>{selected.species.description}</p>
            <div className="spotlight-meta">
              <span>
                {t.depth}: {selected.species.depthRangeM[0]}–{selected.species.depthRangeM[1]}m
              </span>
              <span>
                {t.temp}: {selected.species.tempRangeC[0]}–{selected.species.tempRangeC[1]}°C
              </span>
              {selected.species.requiresFlashlight && (
                <span className="torch-tag">
                  <Flashlight size={12} /> {t.lightReactive}
                </span>
              )}
            </div>
            <div className="fun-fact">
              <strong>{t.fieldNote}:</strong> {selected.species.funFact}
            </div>
          </div>
        )}

        <div className="species-list">
          {speciesList.map((inst) => (
            <button
              key={inst.instanceId}
              type="button"
              className={`species-row ${
                selected?.instanceId === inst.instanceId ? 'active' : ''
              } ${inst.discovered ? 'discovered' : ''}`}
              onClick={() => onSelect(inst)}
            >
              <span
                className="color-dot"
                style={{ backgroundColor: inst.species.colorHex }}
              />
              <div className="species-row-text">
                <strong>
                  {inst.discovered ? formatSpeciesForT(inst.species.commonName, t) : t.undiscovered}
                </strong>
                <span>
                  {inst.discovered
                    ? inst.species.scientificName
                    : inst.species.requiresFlashlight
                      ? t.hintFlashlight
                      : `${t.hintDepth} ${Math.round(-inst.position[1])}m`}
                </span>
              </div>
              {inst.discovered && <Eye size={15} className="seen-icon" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
