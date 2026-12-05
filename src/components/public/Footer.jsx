import React from "react";

const Footer = () => {
    return (
        <footer className="bg-black py-3 px-4 w-full">
            <p className="text-neutral-300 font-general font-normal text-center text-sm sm:text-base">
                Developed by{" "}
                <a
                    href="https://thinakaran.dev/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline text-white hover:text-orange-300 transition-colors"
                >
                    Thinakaran Manokaran
                </a>
            </p>
        </footer>
    );
};

export default Footer;
