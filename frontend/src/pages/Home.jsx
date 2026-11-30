import { Link } from 'react-router-dom';
import HeroCarousel from '../components/HeroCarousel';
import ColecoesDestaque from '../components/ColecoesDestaque';
import VitrineProdutos from '../components/VitrineProdutos';

export default function Home() {
	return (
		<>
			<HeroCarousel />
			<ColecoesDestaque />
            <VitrineProdutos/>
		</>
	);
}
