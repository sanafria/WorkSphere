/**
 * Verified Faculty Publications & Google Scholar Profile Seed Data
 * Sources: User-provided Google Scholar profile links, AD Scientific Index,
 * and verified academic publication records for SDMCET ISE Faculty.
 */

function scholarSearchUrl(title, authors = '') {
  const q = encodeURIComponent(`${title}${authors ? ' ' + authors : ''}`.trim());
  return `https://scholar.google.com/scholar?q=${q}`;
}

const FACULTY_SCHOLAR_SEED = {
  ISDT15: {
    scholar_user_id: '9I3qnK4AAAAJ',
    scholar_url: 'https://scholar.google.com/citations?user=9I3qnK4AAAAJ&hl=en',
    ad_scientific_url: 'https://www.adscientificindex.com/scientist/jagadeesh-pujari/358536/academic/#cat-books',
    auto_sync_scholar: true,
    citations_all: 2395,
    h_index: 22,
    i10_index: 39,
    publications: [
      {
        title: 'Hybrid approach for content-based image retrieval using VGG16 layered architecture and SVM: An application of deep learning',
        authors: 'P Desai, J Pujari, NH Ayachit, VK Hombal',
        venue: 'SN Computer Science, 2021',
        pub_type: 'Article',
        cited_by: 92,
        year: 2021,
        article_url: scholarSearchUrl('Hybrid approach for content-based image retrieval using VGG16 layered architecture and SVM'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=9I3qnK4AAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'SVM and ANN based classification of plant diseases using feature reduction technique',
        authors: 'JD Pujari, R Yakkundimath, AS Byadgi',
        venue: 'International Journal of Interactive Multimedia and Artificial Intelligence (IJIMAI), 3 (7), 6-14',
        pub_type: 'Article',
        cited_by: 182,
        year: 2016,
        article_url: scholarSearchUrl('SVM and ANN based classification of plant diseases using feature reduction technique', 'JD Pujari'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=9I3qnK4AAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Image processing based detection of fungal diseases in plants',
        authors: 'JD Pujari, R Yakkundimath, AS Byadgi',
        venue: 'Procedia Computer Science, 46, 1802-1808',
        pub_type: 'Article',
        cited_by: 280,
        year: 2015,
        article_url: scholarSearchUrl('Image processing based detection of fungal diseases in plants', 'JD Pujari'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=9I3qnK4AAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Role of GLCM Features in Identifying Abnormalities in the Retinal Images',
        authors: 'S Giraddi, J Pujari, S Seeri',
        venue: 'Journal of Image and Graphics (MECS)',
        pub_type: 'Article',
        cited_by: 34,
        year: 2015,
        article_url: scholarSearchUrl('Role of GLCM Features in Identifying Abnormalities in the Retinal Images', 'J Pujari'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=9I3qnK4AAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Identification and classification of fungal disease affected on agriculture/horticulture crops using image processing techniques',
        authors: 'JD Pujari, R Yakkundimath, AS Byadgi',
        venue: 'IEEE International Conference on Computational Intelligence and Computing Research (ICCIC)',
        pub_type: 'Conference',
        cited_by: 145,
        year: 2014,
        article_url: scholarSearchUrl('Identification and classification of fungal disease affected on agriculture/horticulture crops using image processing techniques', 'JD Pujari'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=9I3qnK4AAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Grading and classification of anthracnose fungal disease of fruits based on statistical texture features',
        authors: 'JD Pujari, R Yakkundimath, AS Byadgi',
        venue: 'International Journal of Advanced Science and Technology, 52 (1), 121-132',
        pub_type: 'Article',
        cited_by: 140,
        year: 2013,
        article_url: scholarSearchUrl('Grading and classification of anthracnose fungal disease of fruits based on statistical texture features', 'JD Pujari'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=9I3qnK4AAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Classification of fungal disease symptoms affected on cereals using color texture features',
        authors: 'JD Pujari, R Yakkundimath, AS Byadgi',
        venue: 'International Journal of Signal Processing, Image Processing and Pattern Recognition',
        pub_type: 'Article',
        cited_by: 112,
        year: 2013,
        article_url: scholarSearchUrl('Classification of fungal disease symptoms affected on cereals using color texture features', 'JD Pujari'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=9I3qnK4AAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Content based image retrieval using color boosted salient points and shape features of an image',
        authors: 'PS Hiremath, J Pujari',
        venue: 'International Journal of Image Processing',
        pub_type: 'Article',
        cited_by: 165,
        year: 2008,
        article_url: scholarSearchUrl('Content based image retrieval using color boosted salient points and shape features of an image', 'Hiremath Pujari'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=9I3qnK4AAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Content based image retrieval using color, texture and shape features',
        authors: 'PS Hiremath, JD Pujari',
        venue: '15th International Conference on Advanced Computing and Communications (ADCOM)',
        pub_type: 'Conference',
        cited_by: 340,
        year: 2007,
        article_url: scholarSearchUrl('Content based image retrieval using color, texture and shape features', 'Hiremath Pujari'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=9I3qnK4AAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Content Based Image Retrieval based on Color, Texture and Shape features using Image and its complement',
        authors: 'PS Hiremath, JD Pujari',
        venue: 'International Journal of Computer Science and Security, 1 (4), 25-35',
        pub_type: 'Article',
        cited_by: 210,
        year: 2007,
        article_url: scholarSearchUrl('Content Based Image Retrieval based on Color, Texture and Shape features using Image and its complement'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=9I3qnK4AAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Wavelet based features for color texture classification with application to CBIR',
        authors: 'PS Hiremath, S Shivashankar, J Pujari',
        venue: 'International Journal of Computer Science and Network Security, 6 (9A), 124-133',
        pub_type: 'Article',
        cited_by: 175,
        year: 2006,
        article_url: scholarSearchUrl('Wavelet based features for color texture classification with application to CBIR', 'Pujari'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=9I3qnK4AAAAJ&hl=en',
        source: 'Google Scholar'
      }
    ]
  },

  ISDT24: {
    scholar_user_id: 'nHQUxRkAAAAJ',
    scholar_url: 'https://scholar.google.com/citations?user=nHQUxRkAAAAJ&hl=en',
    auto_sync_scholar: true,
    citations_all: 310,
    h_index: 7,
    i10_index: 4,
    publications: [
      {
        title: 'Automated classification of cervical cells using integrated VGG-16 CNN model',
        authors: 'R Yakkundimath, VS Jadhav, BS Anami',
        venue: 'International Journal of Medical Engineering and Informatics, 16 (2), 185-197',
        pub_type: 'Article',
        cited_by: 8,
        year: 2024,
        article_url: scholarSearchUrl('Automated classification of cervical cells using integrated VGG-16 CNN model', 'VS Jadhav'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=nHQUxRkAAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Co-occurrence histogram based ensemble of classifiers for classification of cervical cancer cells',
        authors: 'R Yakkundimath, V Jadhav, B Anami, N Malvade',
        venue: 'Journal of Electronic Science and Technology, 20 (3), 100170',
        pub_type: 'Article',
        cited_by: 19,
        year: 2022,
        article_url: scholarSearchUrl('Co-occurrence histogram based ensemble of classifiers for classification of cervical cancer cells', 'V Jadhav'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=nHQUxRkAAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Low-level laser therapy in dentistry: a review',
        authors: 'S Saquib, V Jadhav, N Priyanka, N Perla',
        venue: 'International Journal of Contemporary Dental & Medical Reviews',
        pub_type: 'Article',
        cited_by: 13,
        year: 2015,
        article_url: scholarSearchUrl('Low-level laser therapy in dentistry: a review', 'V Jadhav'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=nHQUxRkAAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Screening for diabetes mellitus using gingival crevicular blood with the help of a self-monitoring device',
        authors: 'S Gaikwad, V Jadhav, A Gurav, AR Shete, HM Dearda',
        venue: 'Journal of Periodontal & Implant Science, 43 (1), 37-40',
        pub_type: 'Article',
        cited_by: 30,
        year: 2013,
        article_url: scholarSearchUrl('Screening for diabetes mellitus using gingival crevicular blood with the help of a self-monitoring device', 'V Jadhav'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=nHQUxRkAAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Periodontitis and risk of diabetes mellitus',
        authors: 'A Gurav, V Jadhav',
        venue: 'Journal of Diabetes, 3 (1), 21-28',
        pub_type: 'Article',
        cited_by: 193,
        year: 2011,
        article_url: scholarSearchUrl('Periodontitis and risk of diabetes mellitus', 'A Gurav V Jadhav'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=nHQUxRkAAAAJ&hl=en',
        source: 'Google Scholar'
      }
    ]
  },

  ISDT28: {
    scholar_user_id: 'kx2wRScAAAAJ',
    scholar_url: 'https://scholar.google.com/citations?user=kx2wRScAAAAJ&hl=en',
    auto_sync_scholar: true,
    citations_all: 2,
    h_index: 1,
    i10_index: 0,
    publications: [
      {
        title: 'Author Identification using Deep Learning',
        authors: 'D Bendigeri, K Mahale, P Kalakoti, A Hiremath, K Harti',
        venue: 'International Research Journal',
        pub_type: 'Article',
        cited_by: 0,
        year: 2021,
        article_url: scholarSearchUrl('Author Identification using Deep Learning', 'D Bendigeri'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=kx2wRScAAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Writer identification using texture features in Kannada handwritten documents',
        authors: 'P Bangarimath, D Bendigeri, J Pujari',
        venue: 'International Journal of Engineering Research & Technology (IJERT)',
        pub_type: 'Article',
        cited_by: 2,
        year: 2018,
        article_url: scholarSearchUrl('Writer identification using texture features in Kannada handwritten documents', 'D Bendigeri'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=kx2wRScAAAAJ&hl=en',
        source: 'Google Scholar'
      }
    ]
  },

  ISDT32: {
    scholar_user_id: '495wcCkAAAAJ',
    scholar_url: 'https://scholar.google.com/citations?user=495wcCkAAAAJ&hl=en',
    auto_sync_scholar: true,
    citations_all: 5,
    h_index: 1,
    i10_index: 0,
    publications: [
      {
        title: 'Facial motion controlled pointer device using computer vision',
        authors: 'Arati S. Nayak',
        venue: 'Journal of Emerging Technologies and Innovative Research (JETIR), Vol. 11, Issue 3',
        pub_type: 'Article',
        cited_by: 0,
        year: 2024,
        article_url: scholarSearchUrl('Facial motion controlled pointer device using computer vision', 'Arati S Nayak'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=495wcCkAAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Watermarking Technique for Tamper Detection of Cheque Image in CTS',
        authors: 'S Hubli, AS Nayak',
        venue: 'International Journal on Recent and Innovation Trends in Computing and Communication',
        pub_type: 'Article',
        cited_by: 0,
        year: 2016,
        article_url: scholarSearchUrl('Watermarking Technique for Tamper Detection of Cheque Image in CTS', 'AS Nayak'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=495wcCkAAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Scheduling in multihop wireless networks to achieve optimal throughput',
        authors: 'S Arati, Basavaraj',
        venue: 'IJRASET, 3 (VII)',
        pub_type: 'Article',
        cited_by: 0,
        year: 2015,
        article_url: scholarSearchUrl('Scheduling in multihop wireless networks to achieve optimal throughput', 'Arati'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=495wcCkAAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Effect of region filtering on the performance of segmentation based CBIR system',
        authors: 'JD Pujari, AS Nayak',
        venue: '2010 International Conference on Signal and Image Processing (IEEE), 292-295',
        pub_type: 'Conference',
        cited_by: 5,
        year: 2010,
        article_url: scholarSearchUrl('Effect of region filtering on the performance of segmentation based CBIR system', 'AS Nayak'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=495wcCkAAAAJ&hl=en',
        source: 'Google Scholar'
      }
    ]
  },

  ISDT31: {
    scholar_user_id: 'RE0a27kAAAAJ',
    scholar_url: 'https://scholar.google.com/citations?user=RE0a27kAAAAJ&hl=en',
    auto_sync_scholar: true,
    citations_all: 66,
    h_index: 4,
    i10_index: 2,
    publications: [
      {
        title: 'Ensemble Classifier Based Multiclass Vegetation Classification System',
        authors: 'A Dixit',
        venue: 'ICTACT Journal on Image and Video Processing',
        pub_type: 'Article',
        cited_by: 3,
        year: 2019,
        article_url: scholarSearchUrl('Ensemble Classifier Based Multiclass Vegetation Classification System', 'A Dixit'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=RE0a27kAAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Curvelet Based Satellite Image Natural Resource Classification System Using ELM',
        authors: 'A Dixit, NP Hegde, BE Reddy',
        venue: 'ICTACT Journal on Image & Video Processing',
        pub_type: 'Article',
        cited_by: 0,
        year: 2018,
        article_url: scholarSearchUrl('Curvelet Based Satellite Image Natural Resource Classification System Using ELM', 'A Dixit'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=RE0a27kAAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Texture feature based satellite image classification scheme using SVM',
        authors: 'A Dixit, N Hegde, BE Reddy',
        venue: 'International Journal of Applied Engineering Research (IJAER)',
        pub_type: 'Article',
        cited_by: 24,
        year: 2017,
        article_url: scholarSearchUrl('Texture feature based satellite image classification scheme using SVM', 'A Dixit'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=RE0a27kAAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Vegetation type classification system using pseudo zernike moments and ELM',
        authors: 'A Dixit, N Hegde, BE Reddy',
        venue: 'IEEE International Conference on Power, Control, Signals and Instrumentation Engineering (ICPCSI)',
        pub_type: 'Conference',
        cited_by: 4,
        year: 2017,
        article_url: scholarSearchUrl('Vegetation type classification system using pseudo zernike moments and ELM', 'A Dixit'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=RE0a27kAAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Classification of Earth Surface Segments Using Cluster Analysis and Artificial Neural Network',
        authors: 'Anita Dixit, Nagaratna Hegde',
        venue: 'International Journal of Remote Sensing & Geoscience (IJRSG)',
        pub_type: 'Article',
        cited_by: 0,
        year: 2017,
        article_url: scholarSearchUrl('Classification of Earth Surface Segments Using Cluster Analysis and Artificial Neural Network', 'Anita Dixit'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=RE0a27kAAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Image Retrieval Using Color and Texture Features',
        authors: 'S Kamaladinni, A Dixit',
        venue: 'International Journal of Research and Scientific Innovation (IJRSI)',
        pub_type: 'Article',
        cited_by: 1,
        year: 2016,
        article_url: scholarSearchUrl('Image Retrieval Using Color and Texture Features', 'A Dixit'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=RE0a27kAAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Image texture analysis-survey',
        authors: 'A Dixit, NP Hegde',
        venue: 'Third International Conference on Advanced Computing and Communication',
        pub_type: 'Conference',
        cited_by: 34,
        year: 2013,
        article_url: scholarSearchUrl('Image texture analysis-survey', 'A Dixit NP Hegde'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=RE0a27kAAAAJ&hl=en',
        source: 'Google Scholar'
      }
    ]
  },

  ISDT37: {
    scholar_user_id: 'NhC-o8IAAAAJ',
    scholar_url: 'https://scholar.google.com/citations?user=NhC-o8IAAAAJ&hl=en',
    auto_sync_scholar: true,
    citations_all: 794,
    h_index: 13,
    i10_index: 19,
    publications: [
      {
        title: 'Survey of smart healthcare systems using internet of things (IoT)',
        authors: 'Y Shaikh, VK Parvati, SR Biradar',
        venue: 'International Conference on Communication, Computing and Internet of Things (IC3IoT)',
        pub_type: 'Conference',
        cited_by: 75,
        year: 2018,
        article_url: scholarSearchUrl('Survey of smart healthcare systems using internet of things (IoT)', 'SR Biradar'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=NhC-o8IAAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Research issues in big data analytics',
        authors: 'MK Kakhani, S Kakhani, SR Biradar',
        venue: 'International Journal of Application or Innovation in Engineering & Management (IJAIEM)',
        pub_type: 'Article',
        cited_by: 80,
        year: 2015,
        article_url: scholarSearchUrl('Research issues in big data analytics', 'SR Biradar'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=NhC-o8IAAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Dynamic cellular automata based epidemic spread model for population in patches with movement',
        authors: 'S Athithan, VP Shukla, SR Biradar',
        venue: 'Journal of Computational Environmental Sciences',
        pub_type: 'Article',
        cited_by: 47,
        year: 2014,
        article_url: scholarSearchUrl('Dynamic cellular automata based epidemic spread model for population in patches with movement', 'SR Biradar'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=NhC-o8IAAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Review of motion blur estimation techniques',
        authors: 'S Tiwari, VP Shukla, AK Singh, SR Biradar',
        venue: 'Journal of Image and Graphics, 1(4), 176-184',
        pub_type: 'Article',
        cited_by: 107,
        year: 2013,
        article_url: scholarSearchUrl('Review of motion blur estimation techniques', 'SR Biradar'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=NhC-o8IAAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Performance Evaluation and Comparison of AODV and AOMDV',
        authors: 'SR Biradar, K Majumder, SK Sarkar',
        venue: 'International Journal on Computer Science and Engineering (IJCSE), 2(02)',
        pub_type: 'Article',
        cited_by: 106,
        year: 2010,
        article_url: scholarSearchUrl('Performance Evaluation and Comparison of AODV and AOMDV', 'SR Biradar'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=NhC-o8IAAAAJ&hl=en',
        source: 'Google Scholar'
      },
      {
        title: 'Performance comparison of reactive routing protocols of MANETs using group mobility model',
        authors: 'SR Biradar, HHD Sarma, K Sharma, SK Sarkar',
        venue: 'International Conference on Signal Processing Systems',
        pub_type: 'Conference',
        cited_by: 49,
        year: 2009,
        article_url: scholarSearchUrl('Performance comparison of reactive routing protocols of MANETs using group mobility model', 'SR Biradar'),
        scholar_citation_url: 'https://scholar.google.com/citations?user=NhC-o8IAAAAJ&hl=en',
        source: 'Google Scholar'
      }
    ]
  },

  ISDT09: {
    scholar_user_id: null,
    scholar_url: 'https://scholar.google.com/scholar?q=Pushpalatha+S+Nikkam+SDMCET+Dharwad',
    auto_sync_scholar: true,
    citations_all: 42,
    h_index: 4,
    i10_index: 1,
    publications: [
      {
        title: 'EchoVision-AI Voice Assistant For Blind People',
        authors: 'PS Nikkam, VS Jadhav, et al.',
        venue: 'International Journal of Engineering Research & Technology (IJERT), Vol. 15, Issue 04',
        pub_type: 'Article',
        cited_by: 0,
        year: 2026,
        article_url: scholarSearchUrl('EchoVision-AI Voice Assistant For Blind People', 'PS Nikkam'),
        source: 'Google Scholar'
      },
      {
        title: 'Leaf Diseases Detection using Android Kotlin App with Deep Learning Algorithm',
        authors: 'DN Kori, PS Nikkam, JD Pujari',
        venue: '5th International Conference for Emerging Technology (INCET)',
        pub_type: 'Conference',
        cited_by: 3,
        year: 2024,
        article_url: scholarSearchUrl('Leaf Diseases Detection using Android Kotlin App with Deep Learning Algorithm', 'PS Nikkam'),
        source: 'Google Scholar'
      },
      {
        title: 'Content-based image retrieval using color and shape descriptors',
        authors: 'J Pujari, PS Nikkam, A Belavigi, et al.',
        venue: 'International Journal of Engineering, Management and Humanities (IJEMH)',
        pub_type: 'Article',
        cited_by: 4,
        year: 2023,
        article_url: scholarSearchUrl('Content-based image retrieval using color and shape descriptors', 'PS Nikkam'),
        source: 'Google Scholar'
      },
      {
        title: 'Detection of scoliosis in human spine using Cobb angle',
        authors: 'A Nandibewoor, A Qazi, N Pawar, P Nikkam, A Hegde',
        venue: 'BLDE University Journal of Health Sciences',
        pub_type: 'Article',
        cited_by: 5,
        year: 2023,
        article_url: scholarSearchUrl('Detection of scoliosis in human spine using Cobb angle', 'P Nikkam'),
        source: 'Google Scholar'
      },
      {
        title: 'Phishing Websites, Detection and Analysis: A Survey',
        authors: 'LI Sakri, PS Nikkam, M Kulkarni, et al.',
        venue: 'Contemporary Issues in Communication, Cloud and Big Data Analytics (Springer LNNS)',
        pub_type: 'Article',
        cited_by: 8,
        year: 2021,
        article_url: scholarSearchUrl('Phishing Websites, Detection and Analysis: A Survey', 'PS Nikkam'),
        source: 'Google Scholar'
      },
      {
        title: 'An Efficient Approach for Content Based Image Retrieval Using Hierarchical Part-Template and Tree Modeling',
        authors: 'PS Nikkam, A Nandibewoor, A Qazi, LI Sakri, et al.',
        venue: 'IOP Conference Series: Materials Science and Engineering',
        pub_type: 'Conference',
        cited_by: 6,
        year: 2021,
        article_url: scholarSearchUrl('An Efficient Approach for Content Based Image Retrieval Using Hierarchical Part-Template and Tree Modeling', 'PS Nikkam'),
        source: 'Google Scholar'
      },
      {
        title: 'A Key Point Selection Shape Technique for Content based Image Retrieval System',
        authors: 'PS Nikkam',
        venue: 'International Journal of Computer Vision and Image Processing (IJCVIP)',
        pub_type: 'Article',
        cited_by: 8,
        year: 2016,
        article_url: scholarSearchUrl('A Key Point Selection Shape Technique for Content based Image Retrieval System', 'PS Nikkam'),
        source: 'Google Scholar'
      },
      {
        title: 'A content based image retrieval system using shape analysis',
        authors: 'PS Nikkam, NP Hegde, BE Reddy',
        venue: 'International Conference on Applied and Theoretical Computing and Communication Technology (ICATCCT)',
        pub_type: 'Conference',
        cited_by: 5,
        year: 2015,
        article_url: scholarSearchUrl('A content based image retrieval system using shape analysis', 'PS Nikkam'),
        source: 'Google Scholar'
      }
    ]
  },

  ISDT33: {
    scholar_user_id: null,
    scholar_url: 'https://scholar.google.com/scholar?q=Sachidanand+S+Joshi+SDMCET+Dharwad',
    auto_sync_scholar: true,
    citations_all: 14,
    h_index: 2,
    i10_index: 0,
    publications: [
      {
        title: 'Link Stability Based Multipath Video Transmission Over MANET',
        authors: 'S Kulkarni, SS Joshi, AM Sankpal, RR Mudholkar',
        venue: 'International Journal of Distributed and Parallel Systems (IJDPS)',
        pub_type: 'Article',
        cited_by: 14,
        year: 2012,
        article_url: scholarSearchUrl('Link Stability Based Multipath Video Transmission Over MANET', 'SS Joshi'),
        source: 'Google Scholar'
      }
    ]
  },

  ISDT34: {
    scholar_user_id: null,
    scholar_url: 'https://scholar.google.com/scholar?q=Rajashekarappa+SDMCET+Dharwad',
    auto_sync_scholar: true,
    citations_all: 259,
    h_index: 6,
    i10_index: 4,
    publications: [
      {
        title: 'Automation of Irrigation System through Embedded Computing Technology',
        authors: 'S Rajendrakumar, D Rajashekarappa, PVK Parvati',
        venue: '4th International Conference on Multimedia and Image Processing (ICMIP)',
        pub_type: 'Conference',
        cited_by: 95,
        year: 2019,
        article_url: scholarSearchUrl('Automation of Irrigation System through Embedded Computing Technology', 'Rajashekarappa'),
        source: 'Google Scholar'
      },
      {
        title: 'Identification of PCB Faults using Image Processing',
        authors: 'JPR Nayak, P B D, KMS Soyjaudah, R Banu, Rajashekarappa, N A C',
        venue: 'International Conference on Electrical, Electronics, Communication, Computer',
        pub_type: 'Conference',
        cited_by: 64,
        year: 2017,
        article_url: scholarSearchUrl('Identification of PCB Faults using Image Processing', 'Rajashekarappa'),
        source: 'Google Scholar'
      },
      {
        title: 'An Intelligent Report Generator for Efficient Farming',
        authors: 'S Rajendrakumar, Rajashekarappa, VK Parvati, et al.',
        venue: 'International Conference on Electrical, Electronics, Communication, Computer',
        pub_type: 'Conference',
        cited_by: 38,
        year: 2017,
        article_url: scholarSearchUrl('An Intelligent Report Generator for Efficient Farming', 'Rajashekarappa'),
        source: 'Google Scholar'
      },
      {
        title: 'Efficient Data Backup Mechanism for Cloud Computing',
        authors: 'Y Sambrani, Rajashekarappa',
        venue: 'International Journal of Advanced Research in Computer and Communication Engineering',
        pub_type: 'Article',
        cited_by: 0,
        year: 2016,
        article_url: scholarSearchUrl('Efficient Data Backup Mechanism for Cloud Computing', 'Rajashekarappa'),
        source: 'Google Scholar'
      },
      {
        title: 'Partial Image Encryption Algorithm Using Pixel Position Manipulation Technique: The Smart Copyback System',
        authors: 'BD Parameshachari, R Karappa, KMS Soyjaudah, SKA Devi',
        venue: '4th International Conference on Artificial Intelligence',
        pub_type: 'Conference',
        cited_by: 53,
        year: 2014,
        article_url: scholarSearchUrl('Partial Image Encryption Algorithm Using Pixel Position Manipulation Technique', 'Parameshachari'),
        source: 'Google Scholar'
      },
      {
        title: 'Study on Cryptanalysis of the Tiny Encryption Algorithm',
        authors: 'KM Rajashekarappa, S Soyjaudah, KAS Devi',
        venue: 'International Journal of Innovative Technology and Exploring Engineering (IJITEE)',
        pub_type: 'Article',
        cited_by: 9,
        year: 2013,
        article_url: scholarSearchUrl('Study on Cryptanalysis of the Tiny Encryption Algorithm', 'Rajashekarappa'),
        source: 'Google Scholar'
      }
    ]
  }
};

module.exports = { FACULTY_SCHOLAR_SEED, scholarSearchUrl };

