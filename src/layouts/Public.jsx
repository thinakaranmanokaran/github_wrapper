import { useCallback, useEffect, useState } from 'react';
import { Header } from '../components';
import { Outlet, useLocation } from 'react-router-dom';
import Footer from '../components/public/Footer';

const Public = () => {
    const { pathname } = useLocation();
    const [menuOpen, setMenuOpen] = useState(false);

    const openHeaderMenu = useCallback(() => setMenuOpen(true), []);
    const closeHeaderMenu = useCallback(() => setMenuOpen(false), []);

    useEffect(() => {
        setMenuOpen(false);
    }, [pathname]);

    return (
        <div className="min-h-screen flex flex-col overflow-x-clip">
            <Header
                menuOpen={menuOpen}
                onMenuOpen={openHeaderMenu}
                onMenuClose={closeHeaderMenu}
            />

            {/* Page Content */}
            <main className="flex-1 pb-12">
                <Outlet context={{ openHeaderMenu }} />
            </main>

            {/* Footer */}
            <Footer />
        </div>
    );
};

export default Public;
