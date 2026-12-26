import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, ObjectId } from 'mongoose';
import { Follower, Followers, Following, Followings } from '../../libs/dto/follow/follow';
import { MemberService } from '../member/member.service';
import { Direction, Message } from '../../libs/enums/common.enum';
import { FollowInquiry } from '../../libs/dto/follow/follow.input';
import {
	lookupAuthMemberFollowed,
	lookupAuthMemberLiked,
	lookupFollowerData,
	lookupFollowingData,
} from '../../libs/config';
import { T } from '../../libs/types/common';

@Injectable()
export class FollowService {
	constructor(
		@InjectModel('Follow') private readonly followModel: Model<Follower | Following>,
		private readonly memberService: MemberService,
	) {}

	public async subscribe(followerId: ObjectId, followingId: ObjectId): Promise<Follower> {
		if (followerId.toString() === followingId.toString()) {
			throw new InternalServerErrorException(Message.SELF_SUBSCRIPTION_DENIED);
		}

		const targetMember = await this.memberService.getMember(null, followingId);
		if (!targetMember) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

		const result = await this.registerSubscription(followerId, followingId);

		await this.memberService.memberStatsEditor({ _id: followerId, targetKey: 'memberFollowings', modifier: 1 });
		//memberFollowings hisolagich maydon
		await this.memberService.memberStatsEditor({ _id: followingId, targetKey: 'memberFollowers', modifier: 1 });
		//memberFollowers hisolagich maydon
		return result;
	}

	private async registerSubscription(followerId: ObjectId, followingId: ObjectId): Promise<Follower> {
		try {
			return await this.followModel.create({
				followingId: followingId,
				followerId: followerId,
			});
		} catch (err) {
			console.log('Error, Service.model:', err instanceof Error ? err.message : String(err));
			throw new BadRequestException(Message.CREATE_FAILED);
		}
	}

	public async unsubscribe(followerId: ObjectId, followingId: ObjectId): Promise<Follower> {
		const targetMember = await this.memberService.getMember(null, followingId);
		if (!targetMember) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

		const result = await this.followModel.findOneAndDelete({
			followingId: followingId,
			followerId: followerId,
		});
		if (!result) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

		await this.memberService.memberStatsEditor({ _id: followerId, targetKey: 'memberFollowings', modifier: -1 });
		await this.memberService.memberStatsEditor({ _id: followingId, targetKey: 'memberFollowers', modifier: -1 });

		return result;
	}

	public async getMemberFollowings(memberId: ObjectId, input: FollowInquiry): Promise<Followings> {
		const { page, limit, search } = input;
		if (!search?.followerId) throw new InternalServerErrorException(Message.BAD_REQUEST); //search ichida followerId mavjud bolmasa
		const match: T = { followerId: search?.followerId };
		console.log('match:', match);

		const result = await this.followModel
			.aggregate([
				//aggregate ma’lumotni bosqichma-bosqich qayta ishlaydigan quvur (pipeline). Har bosqich oldingisining natijasini oladi.
				{ $match: match }, //misol uchun kolleksiyasidan faqat Ali kuzatuvchi bo'lgan 25 ta yozuv qoladi.
				{ $sort: { createdAt: Direction.DESC } }, //Eng yangi follow’lar tepada bo’ladi.
				{
					$facet: {
						//pipline lar tizimiga ajratish.Misol uchun Shu 25 ta hujjatni ikki parallel yo’lga beradi.
						list: [
							//list yo’li (ro’yxat)
							//ikkalasi pagination (sahifalash) uchun
							{ $skip: (page - 1) * limit }, //boshidan nechtasini o'tkazib yuborishni,
							{ $limit: limit }, //undan keyin nechtasini olishni belgilaydi
							lookupAuthMemberLiked(memberId, '$followingId'), //har biri uchun "kuzatilayotgan odamni men like qilganmanmi?" → meLiked
							lookupAuthMemberFollowed({
								//"men uni kuzatyapmanmi?" → meFollowed
								followerId: memberId,
								followingId: '$followingId',
							}), //yani o'zimizni member idmiz orqali kimga like bosganimiz yoki follow bo'lganimizni tekshirish
							// meFollowed

							lookupFollowingData, //membersdan kuzatilayotgan odamning ma'lumotini oladi → followingData
							{ $unwind: '$followingData' }, //followingData massivini bitta obyektga aylantiradi
						],
						metaCounter: [{ $count: 'total' }],
					},
				},
			])
			.exec();
		if (!result.length) throw new InternalServerErrorException(Message.NO_DATA_FOUND);
		//bo'sh array [] bo'lsa, xato chiqaradi.
		return result[0]; /*massiv ichidagi obyektni chiqarish uchun 
	                       result = [ { list: [...], metaCounter: [...] } ]   // massiv ichida 1 ta obyekt
                           result[0] = { list: [...], metaCounter: [...] }    // massivdan olingan obyekt	                                          */
	}

	public async getMemberFollowers(memberId: ObjectId, input: FollowInquiry): Promise<Followers> {
		const { page, limit, search } = input;
		if (!search?.followingId) throw new InternalServerErrorException(Message.BAD_REQUEST);

		const match: T = { followingId: search?.followingId };
		console.log('match:', match);

		const result = await this.followModel
			.aggregate([
				{ $match: match },
				{ $sort: { createdAt: Direction.DESC } },
				{
					$facet: {
						list: [
							{ $skip: (page - 1) * limit },
							{ $limit: limit },
							lookupAuthMemberLiked(memberId, '$followerId'),
							// meLiked
							lookupAuthMemberFollowed({
								followerId: memberId,
								followingId: '$followerId',
							}),
							// meFollowed
							lookupFollowerData,
							{ $unwind: '$followerData' },
						],
						metaCounter: [{ $count: 'total' }],
					},
				},
			])
			.exec();
		if (!result.length) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

		return result[0];
	}
}
