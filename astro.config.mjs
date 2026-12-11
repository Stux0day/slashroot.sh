// @ts-check

import { rehypeHeadingIds, unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig, fontProviders } from 'astro/config';
import { rehypeEspacesInsecables } from './src/lib/typographie.ts';

// https://astro.build/config
export default defineConfig({
	site: 'https://sudo.servebeer.com',
	integrations: [mdx(), sitemap()],
	markdown: {
		// Moteur unified (remark et rehype) plutôt que satteri, celui d'Astro 7
		// par défaut : les plugins rehype de unified s'appliquent aussi aux
		// articles MDX, qui ne passent pas par satteri. Le plugin rend
		// insécables les espaces de la ponctuation française
		// (src/lib/typographie.ts). Il vient après rehypeHeadingIds, pour que
		// les identifiants des titres restent calculés sur le texte d'origine.
		processor: unified({ rehypePlugins: [rehypeHeadingIds, rehypeEspacesInsecables] }),
	},
	// L'ancienne page /about ne contenait que du texte de démonstration :
	// elle renvoie vers l'accueil, qui présente le profil.
	redirects: {
		'/about': '/',
		// L'article d'installation d'Arch Linux a perdu son « facile ».
		'/blog/os/archlinux/archlinux-installation-facile': '/blog/os/archlinux/archlinux-installation/',
		// Articles alignés sur le format d'Arch et de Gentoo (décembre 2026) :
		// fichiers renommés (plus de « facile », d'espaces ni d'accents dans
		// les adresses), doublons fusionnés. Les anciennes adresses suivent.
		'/blog/os/debian/debian-installation-facile': '/blog/os/debian/debian-installation/',
		'/blog/os/redhat/redhat-installation-facile': '/blog/os/redhat/redhat-installation/',
		'/blog/reseaux/cisco': '/blog/reseaux/packet-tracer/',
		'/blog/reseaux/réseaux/cisco': '/blog/reseaux/packet-tracer/',
		'/blog/systeme/virtualisation/proxmox/simple-installation': '/blog/systeme/virtualisation/proxmox/proxmox-installation/',
		'/blog/systeme/virtualisation/proxmox/création-dun-cluster-proxmox': '/blog/systeme/virtualisation/proxmox/proxmox-cluster/',
		'/blog/systeme/virtualisation/proxmox/intel-vt-x--ept-is-not-supported': '/blog/systeme/virtualisation/proxmox/intel-vt-x-ept/',
		'/blog/systeme/webserver/send---alternative-à-wetransfer': '/blog/systeme/webserver/send/',
		'/blog/systeme/webserver/wordpress': '/blog/systeme/webserver/wordpress-apache/',
	},
	fonts: [
		{
			// Police pixel de la bannière d'accueil uniquement.
			provider: fontProviders.google(),
			name: 'VT323',
			cssVariable: '--font-vt323',
			fallbacks: ['ui-monospace', 'monospace'],
		},
		{
			// Toute la barre supérieure : identité, dossiers et liens de section.
			// Lettres volontairement décalées, façon signal corrompu. Ne convient
			// qu'à des étiquettes courtes, jamais à du texte suivi, et devient
			// illisible en dessous d'environ 1rem — d'où les planchers de clamp
			// dans Topbar.astro.
			provider: fontProviders.google(),
			name: 'Rubik Glitch',
			cssVariable: '--font-rubik-glitch',
			fallbacks: ['ui-monospace', 'monospace'],
		},
		// Famille IBM Plex : texte courant, titres et chasse fixe de tout le site.
		// Servie par le site lui-même (téléchargée au build) et déclarée dans
		// BaseHead.astro et index.astro, donc identique sur toutes les pages —
		// elle n'était auparavant chargée que sur l'accueil.
		{
			provider: fontProviders.google(),
			name: 'IBM Plex Sans',
			cssVariable: '--font-plex-sans',
			weights: [400, 500, 700],
			styles: ['normal', 'italic'],
			subsets: ['latin'],
			fallbacks: ['system-ui', 'sans-serif'],
		},
		{
			provider: fontProviders.google(),
			name: 'IBM Plex Sans Condensed',
			cssVariable: '--font-plex-condensed',
			weights: [600, 700],
			styles: ['normal'],
			subsets: ['latin'],
			fallbacks: ['system-ui', 'sans-serif'],
		},
		{
			provider: fontProviders.google(),
			name: 'IBM Plex Mono',
			cssVariable: '--font-plex-mono',
			weights: [400, 500],
			styles: ['normal'],
			subsets: ['latin'],
			fallbacks: ['ui-monospace', 'monospace'],
		},
	],
});
