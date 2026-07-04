// ------------- affiche le titre et la description du Polaroid -------

// import React from 'react';
// import { render } from '@testing-library/react-native';
// import { PolaroidCard } from './PolaroidCard';

// describe('<PolaroidCard />', () => {
  
//   it('affiche le titre et la description du Polaroid', async () => {
    
//     const { getByText } = await render(
//       <PolaroidCard title="Plage à Bali" description="Un coucher de soleil" />
//     );
    
//     expect(getByText("Plage à Bali")).toBeTruthy();
//     expect(getByText("Un coucher de soleil")).toBeTruthy();
    
//   });
// });


// --------------Test Unitaire d'Interaction-----------------

import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { PolaroidCard } from '../app/components/PolaroidCard';

describe('<PolaroidCard />', () => {
  it('affiche le titre et la description du Polaroid', async () => {
    const { getByText } = await render(
      <PolaroidCard id="1" title="Plage à Bali" description="Un coucher de soleil incroyable" />
    );
    expect(getByText("Plage à Bali")).toBeTruthy();
    expect(getByText("Un coucher de soleil incroyable")).toBeTruthy();
  });

  it("appelle onDelete avec le bon identifiant au moment du clic", async () => {
    const mockOnDelete = jest.fn();
    const { getByText } = await render(
      <PolaroidCard id="polaroid-secret-123" title="Montagne" onDelete={mockOnDelete} />
    );
    fireEvent.press(getByText("Supprimer"));
    expect(mockOnDelete).toHaveBeenCalledWith("polaroid-secret-123");
  });
});

