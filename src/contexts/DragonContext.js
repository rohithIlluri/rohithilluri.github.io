import React, { createContext, useContext, useState, useCallback } from 'react';

const DragonContext = createContext({ x: 0, y: 0, visible: false });

export function useDragon() {
  return useContext(DragonContext);
}

export function DragonProvider({ children }) {
  const [state, setState] = useState({ x: 0, y: 0, visible: false });

  const updateDragon = useCallback((x, y, visible) => {
    setState({ x, y, visible });
  }, []);

  return (
    <DragonContext.Provider value={{ ...state, updateDragon }}>
      {children}
    </DragonContext.Provider>
  );
}
