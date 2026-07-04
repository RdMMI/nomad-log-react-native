import React from 'react';
import { render, userEvent } from '@testing-library/react-native';
import { AddPolaroid } from '../app/components/AddPolaroid';

describe('<AddPolaroid />', () => {
  it("soumettre le formulaire appelle l'API avec la bonne note", async () => {
    const mockApiAdd = jest.fn();
    const user = userEvent.setup();
    const { getByPlaceholderText, getByText } = await render(
      <AddPolaroid onAdd={mockApiAdd} />
    );
    await user.type(getByPlaceholderText('Titre'), 'Tokyo');
    await user.type(getByPlaceholderText('Description'), 'Voyage au Japon');
    await user.press(getByText('Ajouter ce souvenir'));
    expect(mockApiAdd).toHaveBeenCalledWith({
      title: 'Tokyo',
      description: 'Voyage au Japon'
    });
  });
});