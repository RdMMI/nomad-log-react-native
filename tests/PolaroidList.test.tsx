// -------------Test de Rendu Conditionnel---------------

import React from 'react';
import { render } from '@testing-library/react-native';
import { PolaroidList } from '../app/components/PolaroidList';

describe('<PolaroidList />', () => {
  it("affiche le message d'absence de souvenir quand la liste est vide", async () => {
    const { getByText } = await render(<PolaroidList memories={[]} />);
    expect(getByText("Aucun souvenir dans cette catégorie. 🌍")).toBeTruthy();
  });

  it("rend les cartes fournies quand la liste contient des données", async () => {
    const mockMemories = [
      { id: '1', title: 'Paris', description: 'Tour Eiffel' },
      { id: '2', title: 'Lyon', description: 'Bouchon lyonnais' }
    ];
    const { getByText } = await render(<PolaroidList memories={mockMemories} />);
    expect(getByText("Paris")).toBeTruthy();
    expect(getByText("Lyon")).toBeTruthy();
  });
});