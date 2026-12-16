// Banco de sugestões: aparecem enquanto você digita o nome do item.
// Quem termina com " *" é vendido por quilo (o app já marca "kg" sozinho).
// Para incluir mais, é só acrescentar um nome entre aspas na lista.
window.CATALOGO = [
  // mercearia
  'Arroz 5 kg', 'Arroz 1 kg', 'Arroz integral 1 kg', 'Feijão carioca 1 kg', 'Feijão preto 1 kg', 'Lentilha', 'Grão-de-bico',
  'Café 500 g', 'Café 250 g', 'Café em cápsula', 'Café solúvel', 'Açúcar 5 kg', 'Açúcar 1 kg', 'Açúcar mascavo', 'Adoçante',
  'Sal', 'Sal grosso', 'Óleo de soja', 'Azeite de oliva', 'Vinagre', 'Farinha de trigo', 'Farinha de mandioca', 'Farofa pronta',
  'Fubá', 'Amido de milho', 'Aveia', 'Granola', 'Macarrão espaguete', 'Macarrão parafuso', 'Macarrão penne', 'Lasanha (massa)',
  'Miojo', 'Molho de tomate', 'Extrato de tomate', 'Maionese', 'Ketchup', 'Mostarda', 'Shoyu', 'Azeitona', 'Milho em lata',
  'Ervilha em lata', 'Atum em lata', 'Sardinha em lata', 'Leite condensado', 'Creme de leite', 'Leite de coco', 'Gelatina',
  'Fermento em pó', 'Achocolatado', 'Chocolate em pó', 'Biscoito recheado', 'Biscoito cream cracker', 'Biscoito maisena',
  'Bolacha de água e sal', 'Torrada', 'Pipoca de micro-ondas', 'Milho de pipoca', 'Cereal matinal', 'Mel', 'Geleia',
  'Doce de leite', 'Pasta de amendoim', 'Tempero pronto', 'Caldo de galinha', 'Caldo de carne', 'Orégano', 'Colorau',
  'Pimenta-do-reino', 'Cominho', 'Canela', 'Louro', 'Chá', 'Barra de cereal', 'Chocolate', 'Bombom', 'Bala', 'Chiclete',
  // padaria
  'Pão francês *', 'Pão de forma', 'Pão integral', 'Pão de queijo', 'Pão de hambúrguer', 'Pão de hot dog', 'Bisnaguinha',
  'Bolo', 'Rosca', 'Sonho',
  // laticínios e frios
  'Leite integral', 'Leite desnatado', 'Leite sem lactose', 'Iogurte', 'Iogurte natural', 'Bebida láctea', 'Requeijão',
  'Manteiga', 'Margarina', 'Queijo muçarela *', 'Queijo prato *', 'Queijo minas', 'Queijo ralado', 'Cream cheese',
  'Presunto *', 'Peito de peru *', 'Mortadela *', 'Salame *', 'Ovos (dúzia)', 'Ovos (30)', 'Nata',
  // açougue
  'Carne moída *', 'Patinho *', 'Acém *', 'Alcatra *', 'Contrafilé *', 'Picanha *', 'Costela *', 'Maminha *', 'Fraldinha *',
  'Coxão mole *', 'Músculo *', 'Bife *', 'Peito de frango *', 'Filé de frango *', 'Coxa e sobrecoxa *', 'Asa de frango *',
  'Frango inteiro *', 'Coração de frango *', 'Linguiça toscana *', 'Linguiça calabresa *', 'Bacon *', 'Lombo *',
  'Bisteca de porco *', 'Costelinha de porco *', 'Peixe *', 'Tilápia *', 'Salmão *', 'Camarão *', 'Salsicha *', 'Hambúrguer',
  'Nuggets', 'Empanado de frango',
  // hortifrúti
  'Tomate *', 'Cebola *', 'Alho *', 'Batata *', 'Batata-doce *', 'Mandioca *', 'Cenoura *', 'Beterraba *', 'Abobrinha *',
  'Abóbora *', 'Chuchu *', 'Berinjela *', 'Pepino *', 'Pimentão *', 'Quiabo *', 'Vagem *', 'Inhame *', 'Gengibre *',
  'Alface', 'Rúcula', 'Agrião', 'Couve', 'Repolho', 'Brócolis', 'Couve-flor', 'Espinafre', 'Cheiro-verde', 'Salsinha',
  'Cebolinha', 'Coentro', 'Hortelã', 'Manjericão', 'Limão *', 'Laranja *', 'Banana *', 'Banana prata *', 'Banana nanica *',
  'Maçã *', 'Pera *', 'Mamão *', 'Melão *', 'Melancia *', 'Abacaxi', 'Manga *', 'Uva *', 'Morango', 'Abacate *', 'Kiwi *',
  'Maracujá *', 'Goiaba *', 'Tangerina *', 'Coco', 'Milho verde',
  // congelados
  'Pizza congelada', 'Lasanha congelada', 'Batata frita congelada', 'Sorvete', 'Polpa de fruta', 'Açaí', 'Gelo',
  // bebidas
  'Água mineral', 'Água com gás', 'Refrigerante', 'Coca-Cola', 'Guaraná', 'Suco de caixinha', 'Suco em pó', 'Cerveja',
  'Vinho', 'Energético', 'Água de coco', 'Chá gelado',
  // limpeza
  'Detergente', 'Sabão em pó', 'Sabão líquido', 'Amaciante', 'Água sanitária', 'Desinfetante', 'Multiuso', 'Limpa-vidro',
  'Álcool', 'Álcool em gel', 'Esponja', 'Palha de aço', 'Pano de chão', 'Pano de prato', 'Saco de lixo', 'Papel toalha',
  'Guardanapo', 'Papel-alumínio', 'Filme plástico', 'Filtro de café', 'Lustra-móveis', 'Sabão em barra', 'Tira-manchas',
  'Inseticida', 'Vassoura', 'Rodo', 'Luva de limpeza', 'Pedra sanitária',
  // higiene
  'Papel higiênico', 'Sabonete', 'Sabonete líquido', 'Shampoo', 'Condicionador', 'Creme de pentear', 'Creme dental',
  'Escova de dente', 'Fio dental', 'Enxaguante bucal', 'Desodorante', 'Absorvente', 'Protetor solar', 'Hidratante',
  'Lâmina de barbear', 'Espuma de barbear', 'Algodão', 'Cotonete', 'Fralda', 'Lenço umedecido', 'Curativo',
  // casa e pet
  'Pilha', 'Lâmpada', 'Fósforo', 'Vela', 'Ração de cachorro', 'Ração de gato', 'Areia de gato', 'Carvão'
];
