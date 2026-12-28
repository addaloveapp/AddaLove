import { useEffect, useRef } from 'react';
import './addy.css';
import './addy-assets.js';
import './addy.js';

export default function AddyMascot() {
    const host = useRef(null);

    useEffect(() => {
        const player = window.Addy.create(host.current, {
            followPointer: true,
            pendant: 'welcome',
            glow: 0.55,
            particles: 0.65,
            greetEvery: 14,
        });
        return () => player.destroy();
    }, []);

    return <div ref={host} className="addy-fill" />;
}
