import type { ClauseItem, ContractDocument, ContractLanguage, ContractType } from '../types/contract';
import { createSafeId } from '../lib/validation';

export interface ContractTemplateMeta {
  type: ContractType;
  labelId: string;
  labelEn: string;
  summaryId: string;
  summaryEn: string;
  defaultTitleId: string;
  defaultTitleEn: string;
  defaultPartyARoleId: string;
  defaultPartyBRoleId: string;
  defaultPartyARoleEn: string;
  defaultPartyBRoleEn: string;
  defaultValue: string;
  preambleId: string;
  preambleEn: string;
  clausesId: Omit<ClauseItem, 'id'>[];
  clausesEn: Omit<ClauseItem, 'id'>[];
}

export const CONTRACT_TEMPLATES: ContractTemplateMeta[] = [
  {
    type: 'MSA',
    labelId: 'Perjanjian Layanan Induk (MSA)',
    labelEn: 'Master Service Agreement (MSA)',
    summaryId: 'Kerangka kerja komersial jangka panjang untuk jasa konsultansi, teknologi, atau agensi.',
    summaryEn: 'Long-term commercial framework for consulting, engineering, or agency engagements.',
    defaultTitleId: 'Perjanjian Kerja Sama Layanan Profesional (Master Service Agreement)',
    defaultTitleEn: 'Master Services Agreement',
    defaultPartyARoleId: 'Pemberi Kerja',
    defaultPartyBRoleId: 'Penyedia Jasa',
    defaultPartyARoleEn: 'Client',
    defaultPartyBRoleEn: 'Service Provider',
    defaultValue: 'IDR 180.000.000',
    preambleId:
      'Perjanjian Kerja Sama Layanan Profesional ini dibuat dan ditandatangani pada tanggal efektif yang tercantum di atas oleh dan antara Pemberi Kerja dan Penyedia Jasa (secara bersama-sama disebut sebagai "Para Pihak"). Bahwa Pemberi Kerja bermaksud menunjuk Penyedia Jasa untuk melaksanakan layanan profesional sesuai rincian dalam Perjanjian ini, dan Penyedia Jasa bersedia menerima penunjukan tersebut berdasarkan syarat dan ketentuan berikut.',
    preambleEn:
      'This Master Services Agreement ("Agreement") is entered into as of the Effective Date by and between Client and Service Provider (collectively, the "Parties"). Client desires to engage Service Provider to perform certain professional services, and Service Provider agrees to perform such services subject to the terms and conditions set forth herein.',
    clausesId: [
      {
        title: 'Ruang Lingkup Layanan',
        category: 'Scope',
        content:
          'Penyedia Jasa wajib melaksanakan layanan profesional, pengiriman hasil kerja (deliverables), dan pemeliharaan sesuai spesifikasi teknis serta jadwal yang disepakati secara tertulis oleh Para Pihak. Setiap perubahan ruang lingkup wajib dituangkan dalam adendum tertulis yang ditandatangani kedua belah pihak.',
      },
      {
        title: 'Nilai Kontrak dan Tata Cara Pembayaran',
        category: 'Payment',
        content:
          'Atas pelaksanaan layanan, Pemberi Kerja wajib membayarkan imbalan jasa sesuai nilai yang disepakati dalam Perjanjian ini. Pembayaran dilakukan selambat-lambatnya 14 (empat belas) hari kalender sejak tanggal diterimanya tagihan (invoice) yang sah dan lengkap oleh Pemberi Kerja melalui transfer bank ke rekening resmi Penyedia Jasa.',
      },
      {
        title: 'Hak Kekayaan Intelektual',
        category: 'IP',
        content:
          'Seluruh hasil kerja khusus yang dikembangkan secara eksklusif bagi Pemberi Kerja berdasarkan Perjanjian ini beralih menjadi milik Pemberi Kerja setelah pelunasan seluruh kewajiban pembayaran terkait. Perangkat lunak dasar, kerangka kerja, atau metodologi milik Penyedia Jasa yang telah ada sebelumnya tetap menjadi milik Penyedia Jasa.',
      },
      {
        title: 'Kerahasiaan Informasi',
        category: 'Confidentiality',
        content:
          'Masing-masing Pihak wajib menjaga kerahasiaan seluruh informasi bisnis, teknis, data pelanggan, serta ketentuan komersial yang diperoleh selama berlangsungnya Perjanjian dan dilarang mengungkapkannya kepada pihak ketiga tanpa persetujuan tertulis sebelumnya, kecuali diwajibkan oleh peraturan perundang-undangan yang berlaku.',
      },
      {
        title: 'Batasan Tanggung Jawab',
        category: 'Liability',
        content:
          'Sejauh diizinkan oleh hukum yang berlaku, total tanggung jawab kumulatif masing-masing Pihak atas setiap klaim yang timbul dari Perjanjian ini tidak melebihi total biaya jasa yang telah dibayarkan oleh Pemberi Kerja dalam jangka waktu 12 (dua belas) bulan terakhir sebelum timbulnya klaim.',
      },
      {
        title: 'Jangka Waktu dan Pengakhiran',
        category: 'Termination',
        content:
          'Perjanjian ini berlaku selama 12 (dua belas) bulan sejak Tanggal Efektif. Salah satu Pihak dapat mengakhiri Perjanjian lebih awal apabila pihak lainnya melakukan wanprestasi material dan gagal memperbaikinya dalam waktu 14 (empat belas) hari kalender setelah menerima pemberitahuan tertulis.',
      },
      {
        title: 'Hukum yang Berlaku dan Penyelesaian Sengketa',
        category: 'General',
        content:
          'Perjanjian ini tunduk pada dan ditafsirkan berdasarkan hukum yang berlaku di wilayah yurisdiksi yang disepakati. Setiap perselisihan wajib diselesaikan terlebih dahulu secara musyawarah untuk mufakat dalam waktu 30 (tiga puluh) hari kalender sebelum ditempuh melalui arbitrase atau pengadilan yang berwenang.',
      },
    ],
    clausesEn: [
      {
        title: 'Scope of Services',
        category: 'Scope',
        content:
          'Service Provider shall perform the professional services and deliver all agreed deliverables in a workmanlike manner consistent with prevailing industry standards. Any material modification to scope, timeline, or deliverables requires a written Change Order executed by authorized representatives of both Parties.',
      },
      {
        title: 'Fees and Payment Terms',
        category: 'Payment',
        content:
          'Client shall pay Service Provider the fees specified in this Agreement. Undisputed invoices are payable within thirty (30) calendar days of receipt. Overdue balances may accrue late charges at the lesser of 1.5% per month or the maximum rate permitted by applicable law.',
      },
      {
        title: 'Intellectual Property Rights',
        category: 'IP',
        content:
          'Upon full payment of applicable fees, all bespoke deliverables created specifically for Client under this Agreement shall vest in Client. Service Provider retains sole ownership of all pre-existing tools, libraries, and generalized know-how.',
      },
      {
        title: 'Confidentiality',
        category: 'Confidentiality',
        content:
          'Each Party agrees to hold the other Party’s Confidential Information in strict confidence using at least the same degree of care it uses to protect its own confidential materials, and not less than reasonable care, for a period of three (3) years following termination.',
      },
      {
        title: 'Limitation of Liability',
        category: 'Liability',
        content:
          'Except for breaches of confidentiality or gross negligence, neither Party shall be liable for indirect, incidental, or consequential damages, and each Party’s aggregate liability shall not exceed the total fees paid or payable under this Agreement during the twelve (12) months preceding the claim.',
      },
      {
        title: 'Term and Termination',
        category: 'Termination',
        content:
          'This Agreement commences on the Effective Date and remains in force for twelve (12) months unless earlier terminated. Either Party may terminate for cause upon fourteen (14) days written notice of a material breach that remains uncured.',
      },
      {
        title: 'Governing Law and Dispute Resolution',
        category: 'General',
        content:
          'This Agreement shall be governed by and construed under the laws of the designated Jurisdiction. The Parties shall endeavor in good faith to resolve any dispute through executive negotiation within thirty (30) days before initiating formal legal proceedings.',
      },
    ],
  },
  {
    type: 'NDA',
    labelId: 'Perjanjian Kerahasiaan (NDA)',
    labelEn: 'Mutual Non-Disclosure Agreement',
    summaryId: 'Perlindungan pertukaran data rahasia, rahasia dagang, dan rencana bisnis sebelum kerja sama.',
    summaryEn: 'Safeguards proprietary data, trade secrets, and commercial plans during discussions.',
    defaultTitleId: 'Perjanjian Kerahasiaan Timbal Balik (Mutual Non-Disclosure Agreement)',
    defaultTitleEn: 'Mutual Non-Disclosure Agreement',
    defaultPartyARoleId: 'Pihak Pertama',
    defaultPartyBRoleId: 'Pihak Kedua',
    defaultPartyARoleEn: 'First Party',
    defaultPartyBRoleEn: 'Second Party',
    defaultValue: 'Non-Moneter',
    preambleId:
      'Perjanjian Kerahasiaan Timbal Balik ini dibuat pada Tanggal Efektif oleh dan antara Pihak Pertama dan Pihak Kedua sehubungan dengan penjajakan potensi kerja sama komersial ("Tujuan"). Untuk mendukung evaluasi Tujuan tersebut, masing-masing Pihak dapat mengungkapkan Informasi Rahasia tertentu kepada Pihak lainnya dengan syarat perlindungan berikut.',
    preambleEn:
      'This Mutual Non-Disclosure Agreement is made as of the Effective Date between the First Party and Second Party in connection with evaluating a potential commercial relationship (the "Purpose"). In connection with the Purpose, each Party may disclose certain Confidential Information subject to the protections below.',
    clausesId: [
      {
        title: 'Definisi Informasi Rahasia',
        category: 'Confidentiality',
        content:
          'Informasi Rahasia mencakup seluruh data keuangan, strategi bisnis, kode sumber, daftar pelanggan, desain produk, harga, serta informasi non-publik lainnya yang diungkapkan secara lisan, tertulis, maupun elektronik yang ditandai rahasia atau secara wajar dipahami bersifat rahasia.',
      },
      {
        title: 'Kewajiban Menjaga Kerahasiaan',
        category: 'Confidentiality',
        content:
          'Pihak Penerima wajib membatasi akses Informasi Rahasia hanya kepada direktur, karyawan, dan penasihat profesionalnya yang memiliki kebutuhan untuk mengetahui (need-to-know) serta telah terikat kewajiban kerahasiaan setara.',
      },
      {
        title: 'Pengecualian Kerahasiaan',
        category: 'General',
        content:
          'Kewajiban kerahasiaan tidak berlaku terhadap informasi yang telah menjadi milik publik bukan karena pelanggaran Perjanjian ini, telah dimiliki secara sah sebelum pengungkapan, atau wajib diungkapkan berdasarkan perintah pengadilan atau otoritas pemerintah yang berwenang.',
      },
      {
        title: 'Pengembalian dan Pemusnahan Informasi',
        category: 'Termination',
        content:
          'Atas permintaan tertulis Pihak Pengungkap atau setelah berakhirnya Tujuan penjajakan, Pihak Penerima wajib mengembalikan atau memusnahkan seluruh salinan Informasi Rahasia dalam waktu 10 (sepuluh) hari kerja serta memberikan konfirmasi tertulis.',
      },
      {
        title: 'Masa Berlaku Kewajiban',
        category: 'General',
        content:
          'Kewajiban perlindungan kerahasiaan dalam Perjanjian ini tetap berlaku selama 3 (tiga) tahun sejak tanggal pengungkapan masing-masing Informasi Rahasia.',
      },
    ],
    clausesEn: [
      {
        title: 'Definition of Confidential Information',
        category: 'Confidentiality',
        content:
          'Confidential Information means any non-public business, financial, technical, commercial, or customer information disclosed by a Disclosing Party to a Receiving Party, whether orally, visually, or in writing, that is designated as confidential or reasonably understood to be proprietary.',
      },
      {
        title: 'Non-Use and Non-Disclosure Obligations',
        category: 'Confidentiality',
        content:
          'The Receiving Party shall use Confidential Information solely to evaluate the Purpose and shall restrict access strictly to personnel and advisors with a legitimate need to know who are bound by written confidentiality obligations.',
      },
      {
        title: 'Exclusions',
        category: 'General',
        content:
          'Confidential Information excludes information that becomes publicly available without breach of this Agreement, was rightfully in the Receiving Party’s possession prior to disclosure, or is independently developed without reference to the Disclosing Party’s information.',
      },
      {
        title: 'Return or Destruction of Materials',
        category: 'Termination',
        content:
          'Upon written request by the Disclosing Party, the Receiving Party shall promptly return or certify destruction of all tangible and electronic copies of Confidential Information within ten (10) business days.',
      },
      {
        title: 'Survival Period',
        category: 'General',
        content:
          'The obligations of confidentiality under this Agreement shall survive for a period of three (3) years from the date of disclosure.',
      },
    ],
  },
  {
    type: 'SaaS',
    labelId: 'Perjanjian Berlangganan SaaS',
    labelEn: 'SaaS Enterprise Subscription',
    summaryId: 'Ketentuan lisensi perangkat lunak berbasis cloud, SLA ketersediaan, dan keamanan data.',
    summaryEn: 'Cloud software licensing terms, uptime SLA commitments, and data protection.',
    defaultTitleId: 'Perjanjian Berlangganan Perangkat Lunak (SaaS Subscription Agreement)',
    defaultTitleEn: 'Enterprise SaaS Subscription Agreement',
    defaultPartyARoleId: 'Pelanggan',
    defaultPartyBRoleId: 'Penyedia Platform',
    defaultPartyARoleEn: 'Customer',
    defaultPartyBRoleEn: 'Provider',
    defaultValue: 'IDR 96.000.000 / tahun',
    preambleId:
      'Perjanjian Berlangganan Perangkat Lunak ini mengatur pemberian hak akses dan penggunaan platform perangkat lunak berbasis cloud yang disediakan oleh Penyedia Platform kepada Pelanggan berdasarkan ketentuan komersial dan jaminan tingkat layanan berikut.',
    preambleEn:
      'This SaaS Subscription Agreement governs Customer’s access to and use of Provider’s cloud-hosted software platform, subject to the subscription tiers, service levels, and data protection commitments outlined below.',
    clausesId: [
      {
        title: 'Hak Akses Langganan',
        category: 'Scope',
        content:
          'Penyedia Platform memberikan kepada Pelanggan hak akses non-eksklusif dan tidak dapat dipindahtangankan untuk menggunakan Platform sesuai jumlah kursi pengguna dan kapasitas yang disepakati selama Masa Berlangganan.',
      },
      {
        title: 'Tingkat Layanan (SLA) dan Dukungan Teknis',
        category: 'Scope',
        content:
          'Penyedia Platform menjamin tingkat ketersediaan (uptime) sistem minimal sebesar 99,9% per bulan kalender, tidak termasuk jadwal pemeliharaan terencana yang diberitahukan minimal 48 jam sebelumnya.',
      },
      {
        title: 'Kepemilikan dan Keamanan Data Pelanggan',
        category: 'Confidentiality',
        content:
          'Pelanggan tetap menjadi pemilik penuh atas seluruh Data Pelanggan yang diunggah ke dalam Platform. Penyedia Platform wajib menerapkan standar enkripsi, kontrol akses, dan pencadangan berkala sesuai peraturan perlindungan data pribadi yang berlaku.',
      },
      {
        title: 'Biaya Berlangganan dan Perpanjangan',
        category: 'Payment',
        content:
          'Biaya berlangganan ditagihkan di muka secara tahunan dan wajib dilunasi dalam 14 (empat belas) hari kalender sejak tanggal invoice. Langganan dapat diperpanjang berdasarkan konfirmasi tertulis sebelum masa aktif berakhir.',
      },
    ],
    clausesEn: [
      {
        title: 'Subscription Grant',
        category: 'Scope',
        content:
          'Subject to timely payment of subscription fees, Provider grants Customer a non-exclusive, non-transferable right during the Subscription Term to access and use the Platform for Customer’s internal business operations.',
      },
      {
        title: 'Service Level Commitment',
        category: 'Scope',
        content:
          'Provider shall maintain at least 99.9% monthly uptime availability for production environments, excluding scheduled maintenance windows announced at least forty-eight (48) hours in advance.',
      },
      {
        title: 'Customer Data and Security',
        category: 'Confidentiality',
        content:
          'Customer retains all right, title, and interest in Customer Data. Provider maintains industry-standard administrative, physical, and technical safeguards including encryption at rest and in transit.',
      },
      {
        title: 'Subscription Fees and Renewal',
        category: 'Payment',
        content:
          'Annual subscription fees are invoiced upfront and due within thirty (30) days. Either Party may elect not to renew by giving written notice at least thirty (30) days prior to the end of the current term.',
      },
    ],
  },
  {
    type: 'Partnership',
    labelId: 'Perjanjian Kerja Sama Kemitraan',
    labelEn: 'Strategic Partnership Agreement',
    summaryId: 'Pengaturan kolaborasi bisnis, pembagian peran, pendapatan, dan tata kelola bersama.',
    summaryEn: 'Governs joint commercial collaboration, revenue sharing, and governance.',
    defaultTitleId: 'Perjanjian Kerja Sama Strategis (Strategic Partnership Agreement)',
    defaultTitleEn: 'Strategic Partnership Agreement',
    defaultPartyARoleId: 'Mitra Pertama',
    defaultPartyBRoleId: 'Mitra Kedua',
    defaultPartyARoleEn: 'Partner A',
    defaultPartyBRoleEn: 'Partner B',
    defaultValue: 'Bagi Hasil 60% / 40%',
    preambleId:
      'Perjanjian Kerja Sama Strategis ini disepakati oleh Para Pihak untuk mengintegrasikan keahlian, jaringan pemasaran, dan sumber daya masing-masing dalam pengembangan proyek bersama secara transparan dan saling menguntungkan.',
    preambleEn:
      'This Strategic Partnership Agreement establishes the commercial terms under which the Partners shall collaborate on joint business initiatives, resource allocation, and revenue distribution.',
    clausesId: [
      {
        title: 'Tujuan dan Kontribusi Para Pihak',
        category: 'Scope',
        content:
          'Para Pihak sepakat berkolaborasi dalam pengembangan serta pemasaran inisiatif bersama, di mana Mitra Pertama bertanggung jawab atas infrastruktur dan operasional, sedangkan Mitra Kedua menangani akuisisi pasar dan layanan klien.',
      },
      {
        title: 'Skema Pembagian Pendapatan',
        category: 'Payment',
        content:
          'Pendapatan bersih yang dihasilkan dari kerja sama akan dibagi berdasarkan proporsi yang disepakati setelah dikurangi biaya langsung yang disetujui bersama, dengan rekonsiliasi laporan keuangan dilakukan setiap akhir bulan.',
      },
      {
        title: 'Kemandirian Hubungan Hukum',
        category: 'General',
        content:
          'Perjanjian ini tidak membentuk badan hukum baru, perusahaan patungan permanen, atau hubungan keagenan yang memberi hak satu Pihak mengikat Pihak lainnya secara hukum tanpa persetujuan tertulis.',
      },
    ],
    clausesEn: [
      {
        title: 'Collaborative Scope and Contributions',
        category: 'Scope',
        content:
          'Each Partner shall contribute dedicated operational, technical, and commercial resources as outlined in the joint execution plan, acting in good faith to achieve shared milestones.',
      },
      {
        title: 'Revenue Sharing and Accounting',
        category: 'Payment',
        content:
          'Net revenues generated from joint commercial activities shall be reconciled monthly and distributed within fifteen (15) business days following statement approval.',
      },
      {
        title: 'Independent Contractors',
        category: 'General',
        content:
          'The Partners are independent entities. Nothing herein creates an employment relationship, fiduciary agency, or authority for either Partner to bind the other without prior written consent.',
      },
    ],
  },
  {
    type: 'Employment',
    labelId: 'Perjanjian Kerja Karyawan',
    labelEn: 'Employment Agreement',
    summaryId: 'Kontrak hubungan kerja mencakup jabatan, kompensasi, jam kerja, dan kerahasiaan.',
    summaryEn: 'Defines role responsibilities, compensation, benefits, IP assignment, and confidentiality.',
    defaultTitleId: 'Perjanjian Kerja Waktu Tertentu / Tetap',
    defaultTitleEn: 'Executive & Staff Employment Agreement',
    defaultPartyARoleId: 'Perusahaan',
    defaultPartyBRoleId: 'Karyawan',
    defaultPartyARoleEn: 'Employer',
    defaultPartyBRoleEn: 'Employee',
    defaultValue: 'IDR 18.000.000 / bulan',
    preambleId:
      'Perjanjian Kerja ini dibuat dan ditandatangani antara Perusahaan dan Karyawan untuk mengatur hak, kewajiban, kompensasi, serta syarat hubungan kerja profesional sesuai peraturan ketenagakerjaan yang berlaku.',
    preambleEn:
      'This Employment Agreement sets forth the terms and conditions of employment between Employer and Employee, including duties, compensation, confidentiality, and termination provisions.',
    clausesId: [
      {
        title: 'Jabatan dan Tugas Pokok',
        category: 'Scope',
        content:
          'Perusahaan mempekerjakan Karyawan sesuai jabatan yang ditetapkan dan Karyawan bersedia melaksanakan seluruh tugas serta tanggung jawab operasional secara penuh dedikasi dan profesional.',
      },
      {
        title: 'Kompensasi dan Tunjangan',
        category: 'Payment',
        content:
          'Karyawan berhak menerima gaji pokok bulanan serta tunjangan dan fasilitas sesuai kebijakan Perusahaan, yang dibayarkan selambat-lambatnya pada hari kerja terakhir setiap bulan setelah pemotongan pajak dan iuran wajib sesuai hukum.',
      },
      {
        title: 'Kerahasiaan dan Kepemilikan Hasil Karya',
        category: 'IP',
        content:
          'Seluruh karya cipta, perangkat lunak, dokumentasi, dan inovasi yang dibuat oleh Karyawan selama jam kerja atau menggunakan fasilitas Perusahaan merupakan milik sah Perusahaan sepenuhnya.',
      },
    ],
    clausesEn: [
      {
        title: 'Position and Duties',
        category: 'Scope',
        content:
          'Employer engages Employee in the designated capacity, and Employee agrees to devote full professional working time and best efforts to performing assigned responsibilities.',
      },
      {
        title: 'Compensation and Benefits',
        category: 'Payment',
        content:
          'Employer shall pay Employee the agreed base salary in regular monthly installments, subject to statutory tax withholdings and mandatory social contributions.',
      },
      {
        title: 'Work Product and Confidentiality',
        category: 'IP',
        content:
          'All inventions, materials, and intellectual property developed by Employee within the scope of employment shall be deemed works made for hire owned exclusively by Employer.',
      },
    ],
  },
  {
    type: 'Vendor',
    labelId: 'Perjanjian Pengadaan Vendor',
    labelEn: 'Vendor Supply Agreement',
    summaryId: 'Kontrak pengadaan barang/logistik, spesifikasi mutu, pengiriman, dan garansi.',
    summaryEn: 'Governs goods procurement, delivery SLAs, quality inspection, and warranties.',
    defaultTitleId: 'Perjanjian Pengadaan Barang dan Jasa Vendor',
    defaultTitleEn: 'Vendor Supply and Procurement Agreement',
    defaultPartyARoleId: 'Pembeli',
    defaultPartyBRoleId: 'Pemasok',
    defaultPartyARoleEn: 'Buyer',
    defaultPartyBRoleEn: 'Supplier',
    defaultValue: 'IDR 250.000.000',
    preambleId:
      'Perjanjian Pengadaan ini dibuat oleh dan antara Pembeli dan Pemasok untuk mengatur pembelian, pengiriman, inspeksi kualitas, serta jaminan purna jual atas barang dan jasa yang dipesan.',
    preambleEn:
      'This Vendor Supply Agreement governs Buyer’s purchase and Supplier’s delivery of commercial goods and ancillary services in accordance with agreed quality specifications.',
    clausesId: [
      {
        title: 'Pemesanan dan Pengiriman Barang',
        category: 'Scope',
        content:
          'Pemasok wajib mengirimkan barang sesuai spesifikasi, kuantitas, dan jadwal pada Purchase Order yang disetujui Pembeli. Keterlambatan pengiriman melebihi masa tenggang dapat dikenakan denda keterlambatan sesuai kesepakatan.',
      },
      {
        title: 'Inspeksi dan Jaminan Kualitas',
        category: 'Liability',
        content:
          'Pembeli berhak melakukan pemeriksaan mutu dalam waktu 7 (tujuh) hari kerja setelah penerimaan barang dan menolak atau meminta penggantian tanpa biaya tambahan atas barang yang cacat atau tidak sesuai spesifikasi.',
      },
    ],
    clausesEn: [
      {
        title: 'Purchase Orders and Delivery',
        category: 'Scope',
        content:
          'Supplier shall deliver goods conforming to specifications in issued Purchase Orders on the designated delivery dates. Time is of the essence for all confirmed shipment schedules.',
      },
      {
        title: 'Inspection and Product Warranty',
        category: 'Liability',
        content:
          'Buyer shall have seven (7) business days following delivery to inspect goods and reject non-conforming items at Supplier’s sole expense.',
      },
    ],
  },
];

export const DEFAULT_CLAUSES_LIBRARY: Array<{
  id: string;
  title: string;
  category: string;
  language: ContractLanguage;
  content: string;
}> = [
  {
    id: 'lib_force_majeure_id',
    title: 'Keadaan Kahar (Force Majeure)',
    category: 'General',
    language: 'id',
    content:
      'Tidak satu Pihak pun dianggap melanggar Perjanjian apabila keterlambatan atau kegagalan pelaksanaan kewajiban disebabkan langsung oleh peristiwa di luar kendali wajar (Force Majeure), termasuk bencana alam, kebakaran, epidemi, perang, kerusuhan, atau kebijakan pemerintah yang mengikat. Pihak yang terdampak wajib memberitahukan secara tertulis paling lambat 3 (tiga) hari kerja sejak peristiwa terjadi.',
  },
  {
    id: 'lib_non_solicitation_id',
    title: 'Larangan Pembajakan Karyawan (Non-Solicitation)',
    category: 'General',
    language: 'id',
    content:
      'Selama berlakunya Perjanjian dan selama 12 (dua belas) bulan setelah berakhirnya Perjanjian, masing-masing Pihak dilarang secara langsung maupun tidak langsung membujuk atau merekrut karyawan inti Pihak lainnya yang terlibat langsung dalam pelaksanaan proyek.',
  },
  {
    id: 'lib_data_privacy_id',
    title: 'Kepatuhan Perlindungan Data Pribadi',
    category: 'Confidentiality',
    language: 'id',
    content:
      'Dalam memproses data pribadi apa pun sehubungan dengan Perjanjian ini, Para Pihak wajib mematuhi seluruh ketentuan hukum perlindungan data pribadi yang berlaku (termasuk UU PDP), menerapkan pengamanan teknis yang memadai, serta segera melaporkan setiap insiden kebocoran data dalam waktu paling lambat 24 (dua puluh empat) jam.',
  },
  {
    id: 'lib_indemnity_en',
    title: 'Mutual Indemnification',
    category: 'Liability',
    language: 'en',
    content:
      'Each Party shall defend, indemnify, and hold harmless the other Party and its officers, directors, and employees from and against any third-party claims, damages, liabilities, and reasonable legal fees arising out of bodily injury, tangible property damage, or willful misconduct caused by the indemnifying Party.',
  },
  {
    id: 'lib_force_majeure_en',
    title: 'Force Majeure',
    category: 'General',
    language: 'en',
    content:
      'Neither Party shall be liable for any failure or delay in performance caused by events beyond its reasonable control, including natural disasters, acts of government, war, civil unrest, or widespread utility failures, provided the affected Party gives prompt written notice and uses commercially reasonable efforts to mitigate impact.',
  },
];

export function buildContractFromTemplate(
  type: ContractType,
  language: ContractLanguage,
  ownerId: string,
): ContractDocument {
  const meta = CONTRACT_TEMPLATES.find((t) => t.type === type) ?? CONTRACT_TEMPLATES[0];
  const isEn = language === 'en';
  const rawClauses = isEn ? meta.clausesEn : meta.clausesId;

  return {
    id: createSafeId('ctr'),
    ownerId,
    title: isEn ? meta.defaultTitleEn : meta.defaultTitleId,
    contractType: meta.type,
    language,
    status: 'draft',
    jurisdiction: isEn ? 'Singapore / International Commercial Law' : 'Republik Indonesia (Hukum Perdata RI)',
    effectiveDate: new Date().toISOString().slice(0, 10),
    partyAName: 'PT Nusantara Karya Digital',
    partyARole: isEn ? meta.defaultPartyARoleEn : meta.defaultPartyARoleId,
    partyAAddress: 'Jl. Jenderal Sudirman Kav. 52-53, Jakarta Selatan 12190',
    partyBName: 'PT Mitra Solusi Teknologi',
    partyBRole: isEn ? meta.defaultPartyBRoleEn : meta.defaultPartyBRoleId,
    partyBAddress: 'Jl. Asia Afrika No. 112, Bandung 40261',
    contractValue: meta.defaultValue,
    preamble: isEn ? meta.preambleEn : meta.preambleId,
    clauses: rawClauses.map((c) => ({
      id: createSafeId('cl'),
      title: c.title,
      category: c.category,
      content: c.content,
    })),
  };
}
