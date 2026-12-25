import prisma from '../config/prisma.js';

class CertificateRepository {

    async create(certificateData) {
        return await prisma.certificate.create({ data: certificateData });
    }

    async findById(certificateId, userId) {
        const rawCertificate = await prisma.certificate.findUnique({
            where: { certificateId, userId },
        });
        return rawCertificate;
    }

    async findAllByUserId(userId) {
        const rawCertificates = await prisma.certificate.findMany({
            where: { userId },
        });
        return rawCertificates;
    }

    async update(certificateId, userId, certificateData) {
        return await prisma.certificate.update({
            where: { certificateId, userId },
            data: certificateData,
        });
    }

    async delete(certificateId, userId) {
        return await prisma.certificate.delete({
            where: { certificateId, userId },
        });
    }
}

export default new CertificateRepository();
